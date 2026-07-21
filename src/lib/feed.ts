import type { Comment, Post, ReactionKey } from '@/constants/posts';
import { supabase } from '@/lib/supabase';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Reads from the *_public views (see docs/supabase-schema.sql), not the raw
// tables — those views already apply the same "approved + unexpired, not
// blocked, or yours" visibility rule and leave out the hidden author id
// column. Because of that same rule, your own pending/crisis posts come
// back here too, not just approved ones.
//
// `userId` is only ever used to answer "which of these are mine?" (for the
// Yours tab) — it's your own id, already known to your own device, so
// asking the base `burdens` table "give me the ids where author_id = me"
// doesn't expose anything the _public views weren't already letting you see
// under the "or author_id = auth.uid()" clause of their own RLS policy.
export async function fetchFeed(userId: string): Promise<Post[]> {
  const { data: burdens, error } = await supabase
    .from('burdens_public')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  if (!burdens || burdens.length === 0) return [];

  const burdenIds = burdens.map((b) => b.id);

  const [
    { data: counts, error: countsError },
    { data: comforts, error: comfortsError },
    { data: myReactions, error: reactionsError },
    { data: myReports, error: reportsError },
    { data: myBurdens, error: myBurdensError },
  ] = await Promise.all([
    supabase.from('burden_reaction_counts').select('*').in('burden_id', burdenIds),
    supabase
      .from('comforts_public')
      .select('*')
      .in('burden_id', burdenIds)
      .order('created_at', { ascending: true }),
    // reactions' own RLS only ever returns the signed-in user's rows, so
    // this is already scoped to "my reactions" without filtering by user_id.
    supabase.from('reactions').select('burden_id, kind').in('burden_id', burdenIds),
    // Same story: reports' RLS only ever returns reports *I* filed.
    supabase.from('reports').select('burden_id, comfort_id'),
    // Just ids, just mine — enough to flag isMine below without touching
    // the hidden author_id column anywhere else in this function.
    supabase.from('burdens').select('id').eq('author_id', userId),
  ]);

  if (countsError) throw countsError;
  if (comfortsError) throw comfortsError;
  if (reactionsError) throw reactionsError;
  if (reportsError) throw reportsError;
  if (myBurdensError) throw myBurdensError;

  const mineIds = new Set((myBurdens ?? []).map((b) => b.id as string));

  const countsByBurden = new Map((counts ?? []).map((row) => [row.burden_id, row]));
  const myReactionByBurden = new Map(
    (myReactions ?? []).map((row) => [row.burden_id, row.kind as ReactionKey])
  );
  const reportedBurdenIds = new Set(
    (myReports ?? []).filter((r) => r.burden_id).map((r) => r.burden_id as string)
  );
  const reportedComfortIds = new Set(
    (myReports ?? []).filter((r) => r.comfort_id).map((r) => r.comfort_id as string)
  );

  const commentsByBurden = new Map<string, Comment[]>();
  for (const comfort of comforts ?? []) {
    const list = commentsByBurden.get(comfort.burden_id) ?? [];
    list.push({
      id: comfort.id,
      name: comfort.author_pseudonym,
      text: comfort.body,
      reactions: 0,
      status: comfort.status,
      reported: reportedComfortIds.has(comfort.id),
    });
    commentsByBurden.set(comfort.burden_id, list);
  }

  return burdens.map((burden) => {
    const reactionCounts = countsByBurden.get(burden.id);
    const daysLeft = Math.max(
      0,
      Math.ceil((new Date(burden.expires_at).getTime() - Date.now()) / MS_PER_DAY)
    );

    return {
      id: burden.id,
      type: burden.type,
      room: burden.room,
      name: burden.author_pseudonym,
      aura: [burden.author_aura_start, burden.author_aura_end],
      text: burden.body,
      status: burden.status,
      reactions: {
        hug: reactionCounts?.hug_count ?? 0,
        heart: reactionCounts?.heart_count ?? 0,
        care: reactionCounts?.care_count ?? 0,
      },
      myReaction: myReactionByBurden.get(burden.id) ?? null,
      echoes: 0,
      daysLeft,
      comments: commentsByBurden.get(burden.id) ?? [],
      reported: reportedBurdenIds.has(burden.id),
      isMine: mineIds.has(burden.id),
    };
  });
}
