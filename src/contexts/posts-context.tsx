import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { useAuth } from '@/contexts/auth-context';
import { fetchFeed } from '@/lib/feed';
import { supabase } from '@/lib/supabase';
import type { Post, ReactionKey } from '@/constants/posts';

type NewPostInput = {
  type: Post['type'];
  room: string;
  text: string;
};

type PostsContextValue = {
  posts: Post[];
  isLoading: boolean;
  loadError: string | null;
  react: (postId: string, key: ReactionKey) => Promise<void>;
  addReply: (postId: string, text: string) => Promise<void>;
  addPost: (input: NewPostInput) => Promise<void>;
};

const PostsContext = createContext<PostsContextValue | null>(null);

// Turns a post's reaction counts + myReaction into what they'd look like
// after picking `key` — used for the optimistic update below, and it's a
// pure function of one post so it's easy to apply and to undo.
function applyLocalReaction(post: Post, key: ReactionKey): Post {
  const reactions = { ...post.reactions };
  if (post.myReaction === key) {
    reactions[key] -= 1;
    return { ...post, reactions, myReaction: null };
  }
  if (post.myReaction) reactions[post.myReaction] -= 1;
  reactions[key] += 1;
  return { ...post, reactions, myReaction: key };
}

export function PostsProvider({ children }: PropsWithChildren) {
  const { session, profile } = useAuth();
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

  // Reactions use optimistic UI: the screen updates the instant you tap,
  // before the network call even starts, then rolls back that one post if
  // the write fails. Posting and replying don't — see the explanation sent
  // alongside this change for why the two need different treatment.
  const react = async (postId: string, key: ReactionKey) => {
    if (!session) return;
    const userId = session.user.id;

    const originalPost = posts.find((p) => p.id === postId);
    if (!originalPost) return;
    const previousReaction = originalPost.myReaction;

    setPosts((prev) => prev.map((p) => (p.id === postId ? applyLocalReaction(p, key) : p)));

    try {
      if (previousReaction === key) {
        const { error } = await supabase
          .from('reactions')
          .delete()
          .eq('burden_id', postId)
          .eq('user_id', userId);
        if (error) throw error;
      } else if (previousReaction) {
        const { error } = await supabase
          .from('reactions')
          .update({ kind: key })
          .eq('burden_id', postId)
          .eq('user_id', userId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('reactions')
          .insert({ burden_id: postId, user_id: userId, kind: key });
        if (error) throw error;
      }
    } catch (err) {
      console.error('[reactions] write failed, rolling back', err);
      setPosts((prev) => prev.map((p) => (p.id === postId ? originalPost : p)));
    }
  };

  // Replying is NOT optimistic: it waits for the real row (and its real id)
  // to come back before touching the screen at all, and throws on failure
  // so the caller can show an error and keep the draft instead of it just
  // silently vanishing.
  const addReply = async (postId: string, text: string) => {
    if (!session || !profile) throw new Error('Not signed in yet.');

    const { data, error } = await supabase
      .from('comforts')
      .insert({
        burden_id: postId,
        author_id: session.user.id,
        author_pseudonym: profile.pseudonym,
        body: text,
      })
      .select()
      .single();

    if (error) throw error;

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                { id: data.id, name: data.author_pseudonym, text: data.body, reactions: 0, status: data.status },
              ],
            }
          : p
      )
    );
  };

  // Same non-optimistic shape as addReply: wait for the real row, throw on
  // failure. The crisis check itself happens in compose.tsx, before this is
  // ever called — this function only runs once that's already passed.
  const addPost = async (input: NewPostInput) => {
    if (!session || !profile) throw new Error('Not signed in yet.');

    const { data, error } = await supabase
      .from('burdens')
      .insert({
        author_id: session.user.id,
        author_pseudonym: profile.pseudonym,
        author_aura_start: profile.aura[0],
        author_aura_end: profile.aura[1],
        type: input.type,
        room: input.room,
        body: input.text,
      })
      .select()
      .single();

    if (error) throw error;

    const newPost: Post = {
      id: data.id,
      type: data.type,
      room: data.room,
      name: data.author_pseudonym,
      aura: [data.author_aura_start, data.author_aura_end],
      text: data.body,
      status: data.status,
      reactions: { hug: 0, heart: 0, care: 0 },
      myReaction: null,
      echoes: 0,
      daysLeft: 7,
      comments: [],
    };

    setPosts((prev) => [newPost, ...prev]);
  };

  const value = useMemo(
    () => ({ posts, isLoading, loadError, react, addReply, addPost }),
    [posts, isLoading, loadError, session, profile]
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
