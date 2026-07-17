import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

import { MY_NAME, SEED_POSTS, type Post, type ReactionKey } from '@/constants/posts';

type NewPostInput = {
  type: Post['type'];
  room: string;
  name: string;
  aura: [string, string];
  text: string;
};

type PostsContextValue = {
  posts: Post[];
  react: (postId: number, key: ReactionKey) => void;
  addReply: (postId: number, text: string) => void;
  addPost: (input: NewPostInput) => void;
};

const PostsContext = createContext<PostsContextValue | null>(null);

export function PostsProvider({ children }: PropsWithChildren) {
  const [posts, setPosts] = useState<Post[]>(SEED_POSTS);

  const react = (postId: number, key: ReactionKey) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const reactions = { ...p.reactions };
        if (p.myReaction === key) {
          reactions[key] -= 1;
          return { ...p, reactions, myReaction: null };
        }
        if (p.myReaction) reactions[p.myReaction] -= 1;
        reactions[key] += 1;
        return { ...p, reactions, myReaction: key };
      })
    );
  };

  const addReply = (postId: number, text: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, comments: [...p.comments, { id: Date.now(), name: MY_NAME, text, reactions: 0 }] }
          : p
      )
    );
  };

  const addPost = (input: NewPostInput) => {
    setPosts((prev) => [
      {
        id: Date.now(),
        type: input.type,
        room: input.room,
        name: input.name,
        aura: input.aura,
        text: input.text,
        reactions: { hug: 0, heart: 0, care: 0 },
        myReaction: null,
        echoes: 0,
        daysLeft: 7,
        comments: [],
      },
      ...prev,
    ]);
  };

  const value = useMemo(() => ({ posts, react, addReply, addPost }), [posts]);

  return <PostsContext.Provider value={value}>{children}</PostsContext.Provider>;
}

export function usePosts() {
  const context = useContext(PostsContext);
  if (!context) {
    throw new Error('usePosts must be used within a PostsProvider');
  }
  return context;
}
