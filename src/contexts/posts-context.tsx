import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { useAuth } from '@/contexts/auth-context';
import { fetchFeed } from '@/lib/feed';
import { maybeSoftPromptForPush } from '@/lib/push-notifications';
import { supabase } from '@/lib/supabase';
import type { Post, ReactionKey } from '@/constants/posts';

type NewPostInput = {
  type: Post['type'];
  room: string;
  text: string;
};

// Postgres unique-violation. Reporting/blocking the same thing twice hits
// this — treated as success everywhere below, not an error, since the end
// state (one report row, one block row) is identical either way.
const UNIQUE_VIOLATION = '23505';

type PostsContextValue = {
  posts: Post[];
  isLoading: boolean;
  loadError: string | null;
  refresh: () => Promise<void>;
  react: (postId: string, key: ReactionKey) => Promise<void>;
  addReply: (postId: string, text: string) => Promise<void>;
  addPost: (input: NewPostInput) => Promise<void>;
  reportPost: (postId: string, reason: string | null) => Promise<void>;
  reportComment: (postId: string, commentId: string, reason: string | null) => Promise<void>;
  blockPostAuthor: (postId: string) => Promise<void>;
  blockCommentAuthor: (postId: string, commentId: string) => Promise<void>;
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

  // Guaranteed non-null: PostsProvider only ever mounts inside AuthGate,
  // which doesn't render its children until sign-in has already finished.
  const userId = session!.user.id;

  // useCallback here (keyed only on the effectively-constant userId) gives
  // refetch/refresh a stable identity across renders. That matters because
  // the Today screen passes `refresh` into useFocusEffect — if refresh were
  // a brand-new function every render (as an inline `async () => {}` would
  // be), useFocusEffect would treat that as "the dependencies changed,
  // resubscribe," which re-triggers the effect, which calls refresh, which
  // re-renders, which creates yet another new function — an infinite loop
  // of refetches instead of the intended "once per focus."
  const refetch = useCallback(async () => {
    try {
      const fetched = await fetchFeed(userId);
      setPosts(fetched);
      setLoadError(null);
    } catch (err) {
      console.error('[posts] refetch failed', err);
      setLoadError(err instanceof Error ? err.message : 'Could not load the feed.');
    }
  }, [userId]);

  useEffect(() => {
    setIsLoading(true);
    refetch().finally(() => setIsLoading(false));
  }, [refetch]);

  // Exposed to screens for pull-to-refresh and "came back to this tab"
  // refetches — moderation runs in the background after you post, so this
  // is what actually turns a stale "Gently reviewing" badge into "approved"
  // without needing to fully close and reopen the app.
  const refresh = refetch;

  // Reactions use optimistic UI: the screen updates the instant you tap,
  // before the network call even starts, then rolls back that one post if
  // the write fails. Posting, replying, reporting, and blocking don't — see
  // the explanation sent alongside this change for why reactions are
  // different.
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
        // Giving a brand-new reaction (as opposed to switching or removing
        // one) is "giving comfort" — the moment this app calls engaged
        // enough to gently ask about notifications. Only ever asks once
        // per device; see maybeSoftPromptForPush.
        maybeSoftPromptForPush(userId);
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
                {
                  id: data.id,
                  name: data.author_pseudonym,
                  text: data.body,
                  reactions: 0,
                  status: data.status,
                  reported: false,
                },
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
      daysLeft: 30,
      comments: [],
      reported: false,
      isMine: true,
    };

    setPosts((prev) => [newPost, ...prev]);
  };

  const reportPost = async (postId: string, reason: string | null) => {
    if (!session) throw new Error('Not signed in yet.');

    const { error } = await supabase
      .from('reports')
      .insert({ burden_id: postId, reporter_id: session.user.id, reason });

    if (error && error.code !== UNIQUE_VIOLATION) throw error;

    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, reported: true } : p)));
  };

  const reportComment = async (postId: string, commentId: string, reason: string | null) => {
    if (!session) throw new Error('Not signed in yet.');

    const { error } = await supabase
      .from('reports')
      .insert({ comfort_id: commentId, reporter_id: session.user.id, reason });

    if (error && error.code !== UNIQUE_VIOLATION) throw error;

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, comments: p.comments.map((c) => (c.id === commentId ? { ...c, reported: true } : c)) }
          : p
      )
    );
  };

  // Blocking never sends an author id anywhere from the client — it can't,
  // since burdens_public/comforts_public deliberately don't expose one. The
  // server-side block_author_of function resolves the author from the
  // content id instead. Removes the specific post/comment you acted on
  // immediately, then refetches in the background to also drop any other
  // content by that same author already sitting in the loaded feed.
  const blockPostAuthor = async (postId: string) => {
    const { error } = await supabase.rpc('block_author_of', { target_burden_id: postId });
    if (error) throw error;

    setPosts((prev) => prev.filter((p) => p.id !== postId));
    refetch();
  };

  const blockCommentAuthor = async (postId: string, commentId: string) => {
    const { error } = await supabase.rpc('block_author_of', { target_comfort_id: commentId });
    if (error) throw error;

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) } : p
      )
    );
    refetch();
  };

  const value = useMemo(
    () => ({
      posts,
      isLoading,
      loadError,
      refresh,
      react,
      addReply,
      addPost,
      reportPost,
      reportComment,
      blockPostAuthor,
      blockCommentAuthor,
    }),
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
