import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

import { MY_NAME, SEED_POSTS, type Post, type ReactionKey } from '@/constants/posts';

type PostsContextValue = {
  posts: Post[];
  react: (postId: number, key: ReactionKey) => void;
  addReply: (postId: number, text: string) => void;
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

  const value = useMemo(() => ({ posts, react, addReply }), [posts]);

  return <PostsContext.Provider value={value}>{children}</PostsContext.Provider>;
}

export function usePosts() {
  const context = useContext(PostsContext);
  if (!context) {
    throw new Error('usePosts must be used within a PostsProvider');
  }
  return context;
}
