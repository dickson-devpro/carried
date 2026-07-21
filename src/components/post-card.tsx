import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { ReportSheet } from '@/components/report-sheet';
import { ThemedText } from '@/components/themed-text';
import { Post, REACTIONS, ReactionKey, REVIEW_BADGE_LABEL } from '@/constants/posts';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Matches the "Read more" clamp threshold from docs/carried-final.jsx.
const LONG_TEXT_THRESHOLD = 220;

type PostCardProps = {
  post: Post;
  onReact: (postId: string, key: ReactionKey) => void;
  onReport: (postId: string, reason: string | null) => Promise<void>;
  onBlock: (postId: string) => Promise<void>;
  /** Full, non-tappable view used on the post detail screen. */
  expanded?: boolean;
};

export function PostCard({ post, onReact, onReport, onBlock, expanded = false }: PostCardProps) {
  const theme = useTheme();
  const isGratitude = post.type === 'gratitude';
  const total = post.reactions.hug + post.reactions.heart + post.reactions.care;
  const topReactions = REACTIONS.filter((r) => post.reactions[r.key] > 0)
    .sort((a, b) => post.reactions[b.key] - post.reactions[a.key])
    .slice(0, 3);
  const clamp = !expanded && post.text.length > LONG_TEXT_THRESHOLD;
  const [reportSheetVisible, setReportSheetVisible] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);

  const openPost = () => {
    router.push({ pathname: '/post/[id]', params: { id: post.id } });
  };

  const confirmBlock = () => {
    Alert.alert(
      'Block this stranger?',
      `You'll never see ${post.name}'s posts or replies again. This can't be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            setIsBlocking(true);
            try {
              await onBlock(post.id);
            } catch (err) {
              console.error('[post-card] block failed', err);
              Alert.alert("Couldn't block", 'Please check your connection and try again.');
            } finally {
              setIsBlocking(false);
            }
          },
        },
      ]
    );
  };

  return (
    <>
    <Pressable
      disabled={expanded}
      onPress={openPost}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: isGratitude ? theme.gold : theme.cardBorder,
        },
        pressed && !expanded && styles.pressed,
      ]}>
      <View style={styles.top}>
        <View style={styles.author}>
          <LinearGradient colors={post.aura} style={styles.aura} />
          <View>
            <ThemedText type="smallBold">
              {post.timeCapsule ? `${post.name}, 30 days later` : post.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {isGratitude ? '✨ Gratitude · ' : ''}
              {post.room}
            </ThemedText>
          </View>
        </View>
        <View style={styles.badgeGroup}>
          {post.status !== 'approved' && (
            <View
              style={[styles.reviewBadge, { borderColor: theme.gold, backgroundColor: theme.backgroundSelected }]}>
              <ThemedText type="small" themeColor="gold" style={styles.reviewBadgeText}>
                {REVIEW_BADGE_LABEL[post.status]}
              </ThemedText>
            </View>
          )}
          <View style={[styles.fadeBadge, { borderColor: theme.cardBorder }]}>
            <ThemedText type="small" themeColor="textSecondary">
              {post.daysLeft}d
            </ThemedText>
          </View>
        </View>
      </View>

      <Text numberOfLines={clamp ? 5 : undefined} style={[styles.body, { color: theme.text }]}>
        {post.text}
      </Text>

      {clamp && (
        <ThemedText type="smallBold" themeColor="primary">
          Read more
        </ThemedText>
      )}

      {post.echoes > 0 && (
        <ThemedText type="small" themeColor="success" style={styles.echo}>
          {post.echoes} people are carrying something similar
        </ThemedText>
      )}

      <View style={[styles.actions, { borderTopColor: theme.cardBorder }]}>
        <View style={styles.reactRow}>
          {REACTIONS.map((r) => {
            const active = post.myReaction === r.key;
            return (
              <Pressable
                key={r.key}
                onPress={() => onReact(post.id, r.key)}
                style={({ pressed }) => [
                  styles.reactBtn,
                  { borderColor: theme.cardBorder, backgroundColor: theme.backgroundElement },
                  active && { borderColor: theme.gold, backgroundColor: theme.backgroundSelected },
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.reactEmoji}>{r.emoji}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.reactSummary}>
          <View style={styles.reactStack}>
            {topReactions.map((r, i) => (
              <View
                key={r.key}
                style={[
                  styles.reactStackBadge,
                  {
                    backgroundColor: theme.backgroundElement,
                    borderColor: theme.cardBorder,
                    marginLeft: i === 0 ? 0 : -8,
                    zIndex: topReactions.length - i,
                  },
                ]}>
                <Text style={styles.reactStackEmoji}>{r.emoji}</Text>
              </View>
            ))}
          </View>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {total.toLocaleString()} · {post.comments.length} replies
          </ThemedText>
        </View>
      </View>

      {expanded && (
        <View style={[styles.moderationRow, { borderTopColor: theme.cardBorder }]}>
          {post.reported ? (
            <ThemedText type="small" themeColor="success">
              Reported ✓
            </ThemedText>
          ) : (
            <Pressable onPress={() => setReportSheetVisible(true)} hitSlop={8}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.moderationLink}>
                Report
              </ThemedText>
            </Pressable>
          )}
          <Pressable onPress={confirmBlock} disabled={isBlocking} hitSlop={8}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.moderationLink}>
              {isBlocking ? 'Blocking…' : 'Block this stranger'}
            </ThemedText>
          </Pressable>
        </View>
      )}
    </Pressable>

    <ReportSheet
      visible={reportSheetVisible}
      onClose={() => setReportSheetVisible(false)}
      onSubmit={(reason) => onReport(post.id, reason)}
    />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Spacing.five - 6,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexShrink: 1,
  },
  aura: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  fadeBadge: {
    borderWidth: 1,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
  reviewBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.two,
    paddingVertical: 1,
  },
  reviewBadgeText: {
    fontSize: 10.5,
  },
  body: {
    fontSize: 15.5,
    lineHeight: 23,
  },
  echo: {
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: Spacing.two,
  },
  reactRow: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  reactBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reactEmoji: {
    fontSize: 16,
  },
  reactSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  reactStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reactStackBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reactStackEmoji: {
    fontSize: 11,
  },
  pressed: {
    opacity: 0.7,
  },
  moderationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: Spacing.two,
  },
  moderationLink: {
    textDecorationLine: 'underline',
  },
});
