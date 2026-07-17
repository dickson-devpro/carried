import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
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
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePosts } from '@/contexts/posts-context';
import { useTheme } from '@/hooks/use-theme';

export default function PostDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { posts, react, addReply } = usePosts();
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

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

            <PostCard post={post} onReact={react} expanded />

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
                            Gently reviewing
                          </ThemedText>
                        </View>
                      )}
                    </View>
                    <ThemedText type="small" themeColor="textSecondary">
                      🫂 {comment.reactions}
                    </ThemedText>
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
