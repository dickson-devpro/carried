// Data model matching docs/carried-final.jsx, now backed by Supabase (see
// src/lib/feed.ts). Ids are strings because Supabase's tables use uuid
// primary keys.

export type ReactionKey = 'hug' | 'heart' | 'care';

export type Comment = {
  id: string;
  name: string;
  text: string;
  reactions: number;
};

export type Post = {
  id: string;
  type: 'burden' | 'gratitude';
  room: string;
  name: string;
  aura: [string, string];
  text: string;
  reactions: Record<ReactionKey, number>;
  myReaction: ReactionKey | null;
  echoes: number;
  daysLeft: number;
  comments: Comment[];
  timeCapsule?: boolean;
};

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

export const MY_NAME = 'Kind Compass';
export const MY_AURA: [string, string] = ['#E9E3FB', '#C9B8F0'];

export const BURDEN_ROOMS = [
  'Grief',
  'Money stress',
  'Loneliness',
  'New parents',
  'Health worries',
  'Work',
  'Something else…',
];
