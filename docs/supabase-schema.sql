-- ============================================================================
-- CARRIED — Supabase schema, matching docs/carried-final.jsx
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
--
-- Safe to re-run top to bottom any number of times: every CREATE TABLE and
-- INDEX below is written to skip instead of erroring if the object already
-- exists, every VIEW and POLICY is dropped first if present then recreated,
-- and CREATE OR REPLACE is used for the trigger function. Re-running does
-- NOT alter an existing table's columns/constraints if the table is already
-- there with a different shape — this is "safe to retry," not a migration
-- tool.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- PHASE 1 — TABLES, in dependency order (profiles first since burdens
-- references it; blocks before nothing needs to reference it, but it must
-- exist before Phase 3 defines a policy on burdens that queries it).
-- ---------------------------------------------------------------------------

-- 1. PROFILES — one row per anonymous account. No email, no phone, no name.
--    Requires "Anonymous Sign-ins" turned on in Authentication → Providers.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  pseudonym text not null check (char_length(pseudonym) between 1 and 40),
  aura_start text not null,
  aura_end text not null,
  created_at timestamptz not null default now()
);

-- 2. BURDENS — every post: a burden or a gratitude. Pseudonym + aura are
--    copied onto the post at creation time, so nothing ever needs to look
--    up "who posted this" to display it.
create table if not exists public.burdens (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles (id) on delete set null,
  author_pseudonym text not null,
  author_aura_start text not null,
  author_aura_end text not null,
  type text not null check (type in ('burden', 'gratitude')),
  room text not null check (char_length(room) between 1 and 60),
  body text not null check (char_length(body) between 1 and 1000),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'blocked', 'crisis')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days')
);

create index if not exists burdens_feed_idx on public.burdens (status, expires_at);
create index if not exists burdens_author_idx on public.burdens (author_id);

-- 3. COMFORTS — replies to a burden. Same "pending until reviewed" pattern
--    as burdens, so a reply is not just always public immediately. A reply
--    can be classified 'crisis' too, same as a burden — see moderate-content.
create table if not exists public.comforts (
  id uuid primary key default gen_random_uuid(),
  burden_id uuid not null references public.burdens (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  author_pseudonym text not null,
  body text not null check (char_length(body) between 1 and 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'blocked', 'crisis')),
  created_at timestamptz not null default now()
);

-- `create table if not exists` above only helps on a fresh install — it
-- silently does nothing if `comforts` already exists without this column
-- (like it will if you ran an earlier version of this script). This line
-- adds the column either way, so the script stays safe to re-run.
alter table public.comforts
  add column if not exists status text not null default 'pending'
    check (status in ('pending', 'approved', 'blocked', 'crisis'));

-- Widens an already-existing status column's allowed values to include
-- 'crisis' (Postgres names an inline column CHECK "{table}_{column}_check"
-- by default, so this reliably targets the constraint from either of the
-- two statements above, on a fresh install or an upgrade).
alter table public.comforts drop constraint if exists comforts_status_check;
alter table public.comforts
  add constraint comforts_status_check check (status in ('pending', 'approved', 'blocked', 'crisis'));

create index if not exists comforts_burden_idx on public.comforts (burden_id);

-- 4. REACTIONS — one hug/heart/care per user per burden. The unique
--    constraint below makes a second reaction from the same person on the
--    same post impossible — switching is an UPDATE, not a second row.
create table if not exists public.reactions (
  id uuid primary key default gen_random_uuid(),
  burden_id uuid not null references public.burdens (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('hug', 'heart', 'care')),
  created_at timestamptz not null default now(),
  unique (burden_id, user_id)
);

create index if not exists reactions_burden_idx on public.reactions (burden_id);

-- 5. REPORTS — flag a post for moderator review. Only visible to the
--    person who filed it; there's no moderator role yet.
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  burden_id uuid not null references public.burdens (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  unique (burden_id, reporter_id)
);

-- 6. BLOCKS — hide one pseudonym's future posts from your own feed.
create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- ---------------------------------------------------------------------------
-- PHASE 2 — enable Row Level Security on every table. Idempotent by nature:
-- re-running this on a table that already has RLS enabled is a no-op.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.burdens enable row level security;
alter table public.comforts enable row level security;
alter table public.reactions enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;

-- ---------------------------------------------------------------------------
-- PHASE 3 — POLICIES. All six tables exist by this point, so it's now safe
-- for burdens' policy to reference blocks, comforts to reference burdens,
-- etc. Every policy is dropped first (if present) so this block can be
-- re-run safely after a partial failure or a future edit.
-- ---------------------------------------------------------------------------

-- profiles
drop policy if exists "profiles: read own profile" on public.profiles;
create policy "profiles: read own profile"
  on public.profiles for select
  using (id = auth.uid());

drop policy if exists "profiles: insert own profile" on public.profiles;
create policy "profiles: insert own profile"
  on public.profiles for insert
  with check (id = auth.uid());

drop policy if exists "profiles: update own profile" on public.profiles;
create policy "profiles: update own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- burdens
-- Anyone signed in can read approved, unexpired posts, or their own posts
-- regardless of status — but never a post by someone they've blocked.
drop policy if exists "burdens: read approved+unexpired, or your own" on public.burdens;
create policy "burdens: read approved+unexpired, or your own"
  on public.burdens for select
  using (
    (
      (status = 'approved' and expires_at > now())
      or author_id = auth.uid()
    )
    and not exists (
      select 1 from public.blocks bl
      where bl.blocker_id = auth.uid() and bl.blocked_id = burdens.author_id
    )
  );

-- You can only create posts as yourself, and can't self-approve.
drop policy if exists "burdens: insert your own" on public.burdens;
create policy "burdens: insert your own"
  on public.burdens for insert
  with check (
    author_id = auth.uid()
    and status in ('pending', 'crisis')
  );

-- You can edit your own post only while it's still pending, and an edit
-- can't smuggle in a status change either.
drop policy if exists "burdens: edit your own while still pending" on public.burdens;
create policy "burdens: edit your own while still pending"
  on public.burdens for update
  using (author_id = auth.uid() and status = 'pending')
  with check (author_id = auth.uid() and status in ('pending', 'crisis'));

drop policy if exists "burdens: delete your own" on public.burdens;
create policy "burdens: delete your own"
  on public.burdens for delete
  using (author_id = auth.uid());

-- comforts
-- Your own reply is visible to you regardless of status (so it doesn't
-- feel like it vanished); everyone else's replies need status='approved'
-- and a still-visible parent post.
drop policy if exists "comforts: read replies on posts you can see" on public.comforts;
create policy "comforts: read replies on posts you can see"
  on public.comforts for select
  using (
    author_id = auth.uid()
    or (
      status = 'approved'
      and exists (
        select 1 from public.burdens b
        where b.id = comforts.burden_id
          and (
            (b.status = 'approved' and b.expires_at > now())
            or b.author_id = auth.uid()
          )
      )
    )
  );

-- You can only reply to a post that is actually live in the public feed,
-- and can't self-approve your reply.
drop policy if exists "comforts: insert your own reply on a visible post" on public.comforts;
create policy "comforts: insert your own reply on a visible post"
  on public.comforts for insert
  with check (
    author_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1 from public.burdens b
      where b.id = burden_id
        and b.status = 'approved'
        and b.expires_at > now()
    )
  );

-- You can edit your own reply only while it's still pending, and an edit
-- can't smuggle in a status change either.
drop policy if exists "comforts: edit your own" on public.comforts;
drop policy if exists "comforts: edit your own while still pending" on public.comforts;
create policy "comforts: edit your own while still pending"
  on public.comforts for update
  using (author_id = auth.uid() and status = 'pending')
  with check (author_id = auth.uid() and status = 'pending');

drop policy if exists "comforts: delete your own" on public.comforts;
create policy "comforts: delete your own"
  on public.comforts for delete
  using (author_id = auth.uid());

-- reactions
drop policy if exists "reactions: read your own" on public.reactions;
create policy "reactions: read your own"
  on public.reactions for select
  using (user_id = auth.uid());

drop policy if exists "reactions: insert your own" on public.reactions;
create policy "reactions: insert your own"
  on public.reactions for insert
  with check (user_id = auth.uid());

drop policy if exists "reactions: change your own" on public.reactions;
create policy "reactions: change your own"
  on public.reactions for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "reactions: remove your own" on public.reactions;
create policy "reactions: remove your own"
  on public.reactions for delete
  using (user_id = auth.uid());

-- reports
drop policy if exists "reports: read your own" on public.reports;
create policy "reports: read your own"
  on public.reports for select
  using (reporter_id = auth.uid());

drop policy if exists "reports: insert your own" on public.reports;
create policy "reports: insert your own"
  on public.reports for insert
  with check (reporter_id = auth.uid());

-- blocks
drop policy if exists "blocks: read your own" on public.blocks;
create policy "blocks: read your own"
  on public.blocks for select
  using (blocker_id = auth.uid());

drop policy if exists "blocks: insert your own" on public.blocks;
create policy "blocks: insert your own"
  on public.blocks for insert
  with check (blocker_id = auth.uid());

drop policy if exists "blocks: remove your own" on public.blocks;
create policy "blocks: remove your own"
  on public.blocks for delete
  using (blocker_id = auth.uid());

-- ---------------------------------------------------------------------------
-- PHASE 4 — server-side crisis check. Re-checks crisis language no matter
-- how the row was written (your app, a raw API call, anything), and forces
-- the post to 'crisis' status so it can never appear in the public feed —
-- even if someone bypasses the app's own check entirely.
-- ---------------------------------------------------------------------------
create or replace function public.flag_crisis_content()
returns trigger
language plpgsql
as $$
declare
  crisis_terms text[] := array['end it', 'kill myself', 'not be here', 'suicide', 'hurt myself'];
  term text;
begin
  if new.type = 'burden' then
    foreach term in array crisis_terms loop
      if lower(new.body) like '%' || term || '%' then
        new.status := 'crisis';
        exit;
      end if;
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists burdens_flag_crisis on public.burdens;
create trigger burdens_flag_crisis
  before insert or update on public.burdens
  for each row execute function public.flag_crisis_content();

-- ---------------------------------------------------------------------------
-- PHASE 5 — READ-ONLY VIEWS. Query these from the app, not the raw tables
-- above. They apply the exact same row-visibility rules, minus the columns
-- that would reveal an author's or reactor's real account id.
-- ---------------------------------------------------------------------------

-- `create or replace view` can only ever ADD a column at the end of the
-- list — it errors if a column moves position or changes name, which is
-- exactly what happened when `status` got inserted before `created_at`
-- here. `drop view if exists` + `create view` has no such restriction, so
-- these are safe to reorder or change freely in the future.

-- security_invoker = true → runs as the calling user, so it still obeys
-- burdens' own RLS. Just leaves author_id off the result.
drop view if exists public.burdens_public;
create view public.burdens_public
with (security_invoker = true) as
select
  id, type, room, author_pseudonym, author_aura_start, author_aura_end,
  body, status, created_at, expires_at
from public.burdens;

drop view if exists public.comforts_public;
create view public.comforts_public
with (security_invoker = true) as
select id, burden_id, author_pseudonym, body, status, created_at
from public.comforts;

-- No security_invoker here, on purpose: this view needs to see every
-- user's reaction rows to add up true totals, not just the querying
-- user's own row. It only ever returns numbers, never who reacted.
drop view if exists public.burden_reaction_counts;
create view public.burden_reaction_counts as
select
  burden_id,
  count(*) filter (where kind = 'hug') as hug_count,
  count(*) filter (where kind = 'heart') as heart_count,
  count(*) filter (where kind = 'care') as care_count
from public.reactions
group by burden_id;
