import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { MY_NAME, type Post, type ReactionKey } from '@/constants/posts';
import { fetchFeed } from '@/lib/feed';

type NewPostInput = {
  type: Post['type'];
  room: string;
  name: string;
  aura: [string, string];
  text: string;
};

type PostsContextValue = {
  posts: Post[];
  isLoading: boolean;
  loadError: string | null;
  react: (postId: string, key: ReactionKey) => void;
  addReply: (postId: string, text: string) => void;
  addPost: (input: NewPostInput) => void;
};

const PostsContext = createContext<PostsContextValue | null>(null);

export function PostsProvider({ children }: PropsWithChildren) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    fetchFeed()
      .then((fetched) => {
        if (isMounted) setPosts(fetched);
      })
      .catch((err) => {
        if (isMounted) setLoadError(err instanceof Error ? err.message : 'Could not load the feed.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Reacting, replying, and composing below only update this local list for
  // now — they don't write to Supabase yet. Only the initial feed read is
  // wired up so far.

  const react = (postId: string, key: ReactionKey) => {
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

  const addReply = (postId: string, text: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [...p.comments, { id: String(Date.now()), name: MY_NAME, text, reactions: 0 }],
            }
          : p
      )
    );
  };

  const addPost = (input: NewPostInput) => {
    setPosts((prev) => [
      {
        id: String(Date.now()),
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

  const value = useMemo(
    () => ({ posts, isLoading, loadError, react, addReply, addPost }),
    [posts, isLoading, loadError]
  );

  return <PostsContext.Provider value={value}>{children}</PostsContext.Provider>;
}

export function usePosts() {
  const context = useContext(PostsContext);
  if (!context) {
    throw new Error('usePosts must be used within a PostsProvider');
  }
  return context;
}
