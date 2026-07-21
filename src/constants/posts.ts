// Data model matching docs/carried-final.jsx, now backed by Supabase (see
// src/lib/feed.ts). Ids are strings because Supabase's tables use uuid
// primary keys.

export type ReactionKey = 'hug' | 'heart' | 'care';

export type PostStatus = 'pending' | 'approved' | 'blocked' | 'crisis';
export type CommentStatus = 'pending' | 'approved' | 'blocked' | 'crisis';

export type Comment = {
  id: string;
  name: string;
  text: string;
  reactions: number;
  status: CommentStatus;
  reported: boolean;
};

export type Post = {
  id: string;
  type: 'burden' | 'gratitude';
  room: string;
  name: string;
  aura: [string, string];
  text: string;
  status: PostStatus;
  reactions: Record<ReactionKey, number>;
  myReaction: ReactionKey | null;
  echoes: number;
  daysLeft: number;
  comments: Comment[];
  reported: boolean;
  timeCapsule?: boolean;
  /** True only for posts the signed-in device itself authored — used by the Yours tab. */
  isMine: boolean;
};

// What to show for each non-approved status. 'pending' is genuinely
// still-in-progress — the AI classifier hasn't looked at it yet — but
// 'blocked' and 'crisis' are already-final outcomes that will never turn
// into 'approved' on their own. Lumping all three under one "Gently
// reviewing" badge (the bug this fixes) made a rejected post look like it
// was stuck reviewing forever, no matter how many times you refreshed.
export const REVIEW_BADGE_LABEL: Record<Exclude<PostStatus, 'approved'>, string> = {
  pending: 'Gently reviewing',
  blocked: "Didn't meet our guidelines",
  crisis: 'Held privately for your safety',
};

// Matches the reports.reason CHECK constraint in docs/supabase-schema.sql —
// a one-tap picker, not free text.
export const REPORT_REASONS: { value: string; label: string }[] = [
  { value: 'unkind', label: 'Unkind' },
  { value: 'identifying info', label: 'Identifying info' },
  { value: 'spam', label: 'Spam' },
  { value: 'worried about them', label: 'Worried about them' },
];

export const REACTIONS: { key: ReactionKey; emoji: string; label: string }[] = [
  { key: 'hug', emoji: '🫂', label: 'Hug' },
  { key: 'heart', emoji: '❤️', label: 'Heart' },
  { key: 'care', emoji: '🤗', label: 'Care' },
];

export const FILTER_CHIPS = [
  "Today's edition",
  '✨ Gratitude',
  'Grief',
  'Money stress',
  'Loneliness',
  'Work',
];

// How many posts make up one random "Today's Edition" batch — see
// shuffle() usage in (tabs)/index.tsx. Picked as a reasonable "one sitting"
// amount for now; bump it as post volume grows. If this app gets to the
// point where fetchFeed() is pulling thousands of rows just to keep 20 of
// them, move the random pick server-side (a Postgres function doing
// `order by random() limit N`) instead of raising this number — that keeps
// the amount of data sent to the phone proportional to the edition size, not
// to total site-wide traffic.
export const EDITION_SIZE = 20;

export const BURDEN_ROOMS = [
  'Grief',
  'Money stress',
  'Loneliness',
  'New parents',
  'Health worries',
  'Work',
  'Something else…',
];
