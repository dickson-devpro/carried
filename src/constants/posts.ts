// Hardcoded data ported from docs/carried-final.jsx, standing in for a real
// feed until posts come from a backend.

export type ReactionKey = 'hug' | 'heart' | 'care';

export type Comment = {
  id: number;
  name: string;
  text: string;
  reactions: number;
};

export type Post = {
  id: number;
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

export const SEED_POSTS: Post[] = [
  {
    id: 1,
    type: 'burden',
    room: 'Money stress',
    name: 'Quiet Harbour',
    aura: ['#FDEBD9', '#F6C89A'],
    text: "I've been hiding how bad our finances are from my wife for three months. Every time she talks about the summer holiday I feel sick. I don't know how to start the conversation.",
    reactions: { hug: 184, heart: 52, care: 11 },
    myReaction: null,
    echoes: 3,
    daysLeft: 6,
    comments: [
      {
        id: 1,
        name: 'Second Wind',
        text: 'I hid debt from my husband for a year. The conversation was awful for about ten minutes, and then it was the biggest relief of my life. She married you, not your bank balance.',
        reactions: 41,
      },
      {
        id: 2,
        name: 'North Light',
        text: "Write it down first. I couldn't say it out loud, so I wrote a letter and sat with her while she read it. Holding you today.",
        reactions: 28,
      },
    ],
  },
  {
    id: 2,
    type: 'gratitude',
    room: 'Small wins',
    name: 'Early Frost',
    aura: ['#FFF3D6', '#FFDD94'],
    text: "My daughter hugged me out of nowhere today and said 'you're doing your best, Dad.' She's seven. I needed that more than she'll ever know.",
    reactions: { hug: 96, heart: 402, care: 88 },
    myReaction: 'heart',
    echoes: 0,
    daysLeft: 6,
    comments: [
      {
        id: 1,
        name: 'Warm Stone',
        text: 'Kids see everything. She sees you showing up.',
        reactions: 54,
      },
    ],
  },
  {
    id: 3,
    type: 'burden',
    room: 'Grief',
    name: 'Still Water',
    aura: ['#E3EBFB', '#B7CBF2'],
    text: "It's been 14 months since Dad died and everyone has moved on. I still reach for my phone to call him when Newcastle score.",
    reactions: { hug: 388, heart: 97, care: 27 },
    myReaction: 'hug',
    echoes: 11,
    daysLeft: 2,
    comments: [
      {
        id: 1,
        name: 'Open Door',
        text: "Grief doesn't have a deadline. I still text my mum's old number sometimes. You're not behind, you're just still loving him.",
        reactions: 96,
      },
    ],
  },
  {
    id: 4,
    type: 'burden',
    room: 'Loneliness',
    name: 'Slow River',
    aura: ['#E5F2E8', '#B9DCC2'],
    timeCapsule: true,
    text: "30 days ago I posted that I hadn't spoken to another person in 9 days. Update: I joined the walking group someone here suggested. I've been three times. It's small, but I said 'see you next week' to someone today and meant it.",
    reactions: { hug: 512, heart: 590, care: 102 },
    myReaction: null,
    echoes: 27,
    daysLeft: 5,
    comments: [
      {
        id: 1,
        name: 'First Light',
        text: 'This is why I open this app. Proud of you, stranger.',
        reactions: 203,
      },
    ],
  },
];
