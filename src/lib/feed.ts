import type { Comment, Post } from '@/constants/posts';
import { supabase } from '@/lib/supabase';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Reads from the *_public views (see docs/supabase-schema.sql), not the raw
// tables — those views already apply the same "approved + unexpired, or
// yours" visibility rule and leave out the hidden author id column.
export async function fetchFeed(): Promise<Post[]> {
  const { data: burdens, error } = await supabase
    .from('burdens_public')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  if (!burdens || burdens.length === 0) return [];

  const burdenIds = burdens.map((b) => b.id);

  const [{ data: counts, error: countsError }, { data: comforts, error: comfortsError }] =
    await Promise.all([
      supabase.from('burden_reaction_counts').select('*').in('burden_id', burdenIds),
      supabase
        .from('comforts_public')
        .select('*')
        .in('burden_id', burdenIds)
        .order('created_at', { ascending: true }),
    ]);

  if (countsError) throw countsError;
  if (comfortsError) throw comfortsError;

  const countsByBurden = new Map((counts ?? []).map((row) => [row.burden_id, row]));
  const commentsByBurden = new Map<string, Comment[]>();
  for (const comfort of comforts ?? []) {
    const list = commentsByBurden.get(comfort.burden_id) ?? [];
    list.push({ id: comfort.id, name: comfort.author_pseudonym, text: comfort.body, reactions: 0 });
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
      reactions: {
        hug: reactionCounts?.hug_count ?? 0,
        heart: reactionCounts?.heart_count ?? 0,
        care: reactionCounts?.care_count ?? 0,
      },
      // We don't fetch each user's own reaction yet — reacting still only
      // updates local state for now, same as replying and composing.
      myReaction: null,
      echoes: 0,
      daysLeft,
      comments: commentsByBurden.get(burden.id) ?? [],
    };
  });
}
