import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostCard } from '@/components/post-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { EDITION_SIZE, FILTER_CHIPS } from '@/constants/posts';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { usePosts } from '@/contexts/posts-context';
import { useTheme } from '@/hooks/use-theme';
import { shuffle } from '@/lib/shuffle';

const todayLabel = new Date().toLocaleDateString('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export default function TodayScreen() {
  const theme = useTheme();
  const { posts, isLoading, loadError, refresh, react, reportPost, blockPostAuthor } = usePosts();
  const [filter, setFilter] = useState<string>(FILTER_CHIPS[0]);
  const [awayDismissed, setAwayDismissed] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // The random batch of ids that make up this open's Today's Edition. Kept
  // as its own state, separate from `posts`, so it's picked ONCE — reactions
  // and background refetches update posts' contents in place without
  // reshuffling or resizing the batch out from under someone mid-scroll.
  // Pulling to refresh (below) is the one thing that clears it, so a fresh
  // random batch gets drawn on purpose.
  const [editionIds, setEditionIds] = useState<string[] | null>(null);

  useEffect(() => {
    if (!isLoading && editionIds === null && posts.length > 0) {
      setEditionIds(shuffle(posts.map((p) => p.id)).slice(0, EDITION_SIZE));
    }
  }, [isLoading, posts, editionIds]);

  // Refetches (not reshuffles) every time this tab regains focus — e.g.
  // coming back from the post detail screen, or switching tabs and back —
  // so a post that finished moderation in the background stops showing a
  // stale "Gently reviewing" badge without needing a full app restart.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const onRefresh = async () => {
    setIsRefreshing(true);
    await refresh();
    setEditionIds(null);
    setIsRefreshing(false);
  };

  const editionPosts = useMemo(() => {
    if (!editionIds) return [];
    const byId = new Map(posts.map((p) => [p.id, p]));
    return editionIds.map((id) => byId.get(id)).filter((p): p is (typeof posts)[number] => Boolean(p));
  }, [editionIds, posts]);

  const visiblePosts = useMemo(
    () =>
      editionPosts.filter((p) => {
        if (filter === "Today's edition") return true;
        if (filter === '✨ Gratitude') return p.type === 'gratitude';
        return p.room === filter;
      }),
    [editionPosts, filter]
  );

  const totalHeld = useMemo(
    () => posts.reduce((sum, p) => sum + p.reactions.hug + p.reactions.heart + p.reactions.care, 0),
    [posts]
  );

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={theme.primary} />
          }>
          <View style={styles.header}>
            <View>
              <ThemedText type="small" themeColor="textSecondary">
                {todayLabel}
              </ThemedText>
              <ThemedText style={styles.wordmark}>Carried</ThemedText>
            </View>
            <View style={styles.headerBadge}>
              <ThemedText type="smallBold" themeColor="primary" style={styles.headerBadgeNum}>
                {totalHeld.toLocaleString()}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.headerBadgeLabel}>
                moments of comfort today
              </ThemedText>
            </View>
          </View>

          {!awayDismissed && (
            <View style={[styles.awayCard, { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText style={styles.awayEmoji}>🫂</ThemedText>
              <ThemedText type="small" style={styles.awayText}>
                While you were away, <ThemedText type="smallBold">9 strangers</ThemedText> held what
                you're carrying.
              </ThemedText>
              <Pressable onPress={() => setAwayDismissed(true)} hitSlop={8}>
                <ThemedText type="small" themeColor="textSecondary">
                  ✕
                </ThemedText>
              </Pressable>
            </View>
          )}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}>
            {FILTER_CHIPS.map((chip) => {
              const active = chip === filter;
              return (
                <Pressable
                  key={chip}
                  onPress={() => setFilter(chip)}
                  style={[
                    styles.chip,
                    { borderColor: theme.cardBorder },
                    active && { borderColor: theme.primary, backgroundColor: theme.backgroundSelected },
                  ]}>
                  <ThemedText type="smallBold" themeColor={active ? 'primary' : 'textSecondary'}>
                    {chip}
                  </ThemedText>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={[styles.promptCard, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold" themeColor="primary" style={styles.promptEyebrow}>
              TODAY'S CHECK-IN
            </ThemedText>
            <ThemedText style={styles.promptText}>
              What's one thing — heavy or light — you'd share with a stranger today?
            </ThemedText>
          </View>

          {isLoading ? (
            <View style={styles.statusBlock}>
              <ActivityIndicator color={theme.primary} />
            </View>
          ) : loadError ? (
            <View style={styles.statusBlock}>
              <ThemedText type="smallBold" style={styles.statusText}>
                Couldn't load today's edition
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.statusText}>
                {loadError}
              </ThemedText>
            </View>
          ) : posts.length === 0 ? (
            <View style={styles.statusBlock}>
              <ThemedText type="smallBold" style={styles.statusText}>
                Nothing here yet
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.statusText}>
                Be the first to share something today.
              </ThemedText>
            </View>
          ) : (
            <>
              <ThemedText type="small" themeColor="textSecondary" style={styles.editionLabel}>
                TODAY'S EDITION · {visiblePosts.length} PEOPLE TO HOLD
              </ThemedText>

              <View style={styles.postList}>
                {visiblePosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onReact={react}
                    onReport={reportPost}
                    onBlock={blockPostAuthor}
                  />
                ))}
              </View>

              <View style={styles.endCard}>
                <ThemedText type="smallBold">That's today's edition</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.endText}>
                  {visiblePosts.length} people, all held. A fresh edition arrives tomorrow morning.
                </ThemedText>
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: Spacing.two,
  },
  wordmark: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  headerBadge: {
    alignItems: 'flex-end',
    maxWidth: 120,
  },
  headerBadgeNum: {
    fontSize: 18,
  },
  headerBadgeLabel: {
    textAlign: 'right',
    fontSize: 10.5,
  },
  awayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Spacing.four,
    padding: Spacing.three,
  },
  awayEmoji: {
    fontSize: 20,
  },
  awayText: {
    flex: 1,
  },
  filterRow: {
    gap: Spacing.two,
    paddingVertical: Spacing.half,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  promptCard: {
    borderRadius: Spacing.five,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  promptEyebrow: {
    fontSize: 11,
    letterSpacing: 1,
  },
  promptText: {
    fontSize: 19,
    fontWeight: '600',
    lineHeight: 26,
  },
  editionLabel: {
    fontSize: 11,
    letterSpacing: 1,
    textAlign: 'center',
  },
  postList: {
    gap: Spacing.three,
  },
  statusBlock: {
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.five,
  },
  statusText: {
    textAlign: 'center',
  },
  endCard: {
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.four,
  },
  endText: {
    textAlign: 'center',
    maxWidth: 280,
  },
});
