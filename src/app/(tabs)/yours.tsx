import { useMemo } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostCard } from '@/components/post-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { usePosts } from '@/contexts/posts-context';
import { useTheme } from '@/hooks/use-theme';

export default function YoursScreen() {
  const theme = useTheme();
  const { posts, isLoading, loadError, react, reportPost, blockPostAuthor } = usePosts();

  // `posts` already includes every post this device authored, regardless of
  // status — the same "burdens: read approved+unexpired, or your own" RLS
  // rule that lets the main feed show your own pending post also means it's
  // sitting in this same array. `isMine` (set in feed.ts) is what tells them
  // apart from everyone else's.
  const myPosts = useMemo(() => posts.filter((p) => p.isMine), [posts]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <ThemedText type="small" themeColor="textSecondary">
              Only you can see this
            </ThemedText>
            <ThemedText style={styles.title}>Yours</ThemedText>
          </View>

          {isLoading ? (
            <View style={styles.statusBlock}>
              <ActivityIndicator color={theme.primary} />
            </View>
          ) : loadError ? (
            <View style={styles.statusBlock}>
              <ThemedText type="smallBold" style={styles.statusText}>
                Couldn't load your posts
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.statusText}>
                {loadError}
              </ThemedText>
            </View>
          ) : myPosts.length === 0 ? (
            <View style={styles.statusBlock}>
              <ThemedText type="smallBold" style={styles.statusText}>
                Nothing here yet
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.statusText}>
                Whatever you share next — a burden or a moment of gratitude — will show up here.
              </ThemedText>
            </View>
          ) : (
            <View style={styles.postList}>
              {myPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onReact={react}
                  onReport={reportPost}
                  onBlock={blockPostAuthor}
                />
              ))}
            </View>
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
    paddingTop: Spacing.two,
    gap: Spacing.half,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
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
});
