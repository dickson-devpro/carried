import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostCard } from '@/components/post-card';
import { ReportSheet } from '@/components/report-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { REVIEW_BADGE_LABEL } from '@/constants/posts';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePosts } from '@/contexts/posts-context';
import { useTheme } from '@/hooks/use-theme';

export default function PostDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { posts, react, addReply, reportPost, reportComment, blockPostAuthor, blockCommentAuthor } =
    usePosts();
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [reportingCommentId, setReportingCommentId] = useState<string | null>(null);
  const [blockingCommentId, setBlockingCommentId] = useState<string | null>(null);

  const post = posts.find((p) => p.id === id);

  if (!post) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ThemedText style={styles.notFound}>Post not found.</ThemedText>
        </SafeAreaView>
      </ThemedView>
    );
  }

  const canReply = post.status === 'approved';
  const canSend = !isSending && canReply && draft.trim().length > 0;

  const sendReply = async () => {
    if (!canSend) return;
    setIsSending(true);
    setSendError(null);
    try {
      await addReply(post.id, draft.trim());
      setDraft('');
    } catch (err) {
      console.error('[post detail] addReply failed', err);
      setSendError(err instanceof Error ? err.message : 'Could not send that. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  // Blocking the post's own author makes the post itself vanish from
  // `posts` (RLS excludes it from now on) — go back rather than leave the
  // screen showing "Post not found" for content you just chose to hide.
  const handleBlockPost = async (postId: string) => {
    await blockPostAuthor(postId);
    router.back();
  };

  const confirmBlockComment = (commentId: string, commentName: string) => {
    Alert.alert(
      'Block this stranger?',
      `You'll never see ${commentName}'s posts or replies again. This can't be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            setBlockingCommentId(commentId);
            try {
              await blockCommentAuthor(post.id, commentId);
            } catch (err) {
              console.error('[post detail] block comment author failed', err);
              Alert.alert("Couldn't block", 'Please check your connection and try again.');
            } finally {
              setBlockingCommentId(null);
            }
          },
        },
      ]
    );
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.backBtn}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                ← Back
              </ThemedText>
            </Pressable>

            <PostCard
              post={post}
              onReact={react}
              onReport={reportPost}
              onBlock={handleBlockPost}
              expanded
            />

            <ThemedText type="small" themeColor="textSecondary" style={styles.sectionLabel}>
              {post.comments.length} KIND WORDS
            </ThemedText>

            <View style={styles.comments}>
              {post.comments.map((comment) => (
                <View
                  key={comment.id}
                  style={[
                    styles.comment,
                    { backgroundColor: theme.backgroundElement, borderColor: theme.cardBorder },
                  ]}>
                  <Text style={[styles.commentText, { color: theme.text }]}>{comment.text}</Text>
                  <View style={styles.commentFoot}>
                    <View style={styles.commentAuthorRow}>
                      <ThemedText type="small" themeColor="textSecondary" style={styles.commentName}>
                        {comment.name}
                      </ThemedText>
                      {comment.status !== 'approved' && (
                        <View
                          style={[
                            styles.reviewBadge,
                            { borderColor: theme.gold, backgroundColor: theme.backgroundSelected },
                          ]}>
                          <ThemedText type="small" themeColor="gold" style={styles.reviewBadgeText}>
                            {REVIEW_BADGE_LABEL[comment.status]}
                          </ThemedText>
                        </View>
                      )}
                    </View>
                    <ThemedText type="small" themeColor="textSecondary">
                      🫂 {comment.reactions}
                    </ThemedText>
                  </View>
                  <View style={[styles.commentModerationRow, { borderTopColor: theme.cardBorder }]}>
                    {comment.reported ? (
                      <ThemedText type="small" themeColor="success">
                        Reported ✓
                      </ThemedText>
                    ) : (
                      <Pressable onPress={() => setReportingCommentId(comment.id)} hitSlop={8}>
                        <ThemedText type="small" themeColor="textSecondary" style={styles.moderationLink}>
                          Report
                        </ThemedText>
                      </Pressable>
                    )}
                    <Pressable
                      onPress={() => confirmBlockComment(comment.id, comment.name)}
                      disabled={blockingCommentId === comment.id}
                      hitSlop={8}>
                      <ThemedText type="small" themeColor="textSecondary" style={styles.moderationLink}>
                        {blockingCommentId === comment.id ? 'Blocking…' : 'Block this stranger'}
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          {canReply ? (
            <View
              style={[
                styles.composer,
                { borderTopColor: theme.cardBorder, backgroundColor: theme.background },
              ]}>
              {sendError && (
                <ThemedText type="small" themeColor="gold" style={styles.sendError}>
                  {sendError}
                </ThemedText>
              )}
              <View style={styles.composerRow}>
                <TextInput
                  style={[styles.input, { borderColor: theme.cardBorder, color: theme.text }]}
                  placeholder="Say something kind. It matters more than you think."
                  placeholderTextColor={theme.textSecondary}
                  value={draft}
                  onChangeText={setDraft}
                  multiline
                />
                <Pressable
                  onPress={sendReply}
                  disabled={!canSend}
                  style={({ pressed }) => [
                    styles.sendBtn,
                    { backgroundColor: theme.primary, opacity: canSend ? (pressed ? 0.85 : 1) : 0.4 },
                  ]}>
                  <ThemedText type="smallBold" style={styles.sendBtnText}>
                    {isSending ? '…' : 'Send comfort'}
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          ) : (
            <View
              style={[
                styles.composer,
                { borderTopColor: theme.cardBorder, backgroundColor: theme.background },
              ]}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.pendingNote}>
                Replies open once this post has been reviewed.
              </ThemedText>
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>

      <ReportSheet
        visible={reportingCommentId !== null}
        onClose={() => setReportingCommentId(null)}
        onSubmit={(reason) => reportComment(post.id, reportingCommentId as string, reason)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  notFound: {
    padding: Spacing.four,
  },
  scrollContent: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.four,
    gap: Spacing.three,
  },
  backBtn: {
    paddingVertical: Spacing.two,
    alignSelf: 'flex-start',
  },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: 1,
  },
  comments: {
    gap: Spacing.two,
  },
  comment: {
    borderWidth: 1,
    borderRadius: Spacing.four,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  commentText: {
    fontSize: 14.5,
    lineHeight: 21,
  },
  commentFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  commentAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    flexShrink: 1,
  },
  commentName: {
    fontStyle: 'italic',
  },
  commentModerationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: Spacing.two,
  },
  moderationLink: {
    textDecorationLine: 'underline',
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
  composer: {
    gap: Spacing.one,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  sendError: {
    fontSize: 12,
  },
  pendingNote: {
    textAlign: 'center',
    paddingVertical: Spacing.two,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Spacing.four,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    maxHeight: 100,
    fontSize: 15,
  },
  sendBtn: {
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
  sendBtnText: {
    color: '#FFFFFF',
  },
});
