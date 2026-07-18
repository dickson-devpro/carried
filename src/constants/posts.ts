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

export const BURDEN_ROOMS = [
  'Grief',
  'Money stress',
  'Loneliness',
  'New parents',
  'Health worries',
  'Work',
  'Something else…',
];
