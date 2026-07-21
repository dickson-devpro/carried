import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BURDEN_ROOMS, type Post } from '@/constants/posts';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { usePosts } from '@/contexts/posts-context';
import { useTheme } from '@/hooks/use-theme';

type PostType = Post['type'];
type Stage = 'form' | 'crisis' | 'posted';

// Matches docs/carried-final.jsx's crisisTerms exactly.
const CRISIS_TERMS = ['end it', 'kill myself', 'not be here', 'suicide', 'hurt myself'];

export default function ComposeScreen() {
  const { profile } = useAuth();
  const { addPost } = usePosts();

  const [type, setType] = useState<PostType>('burden');
  const [text, setText] = useState('');
  const [room, setRoom] = useState(BURDEN_ROOMS[0]);
  const [customRoom, setCustomRoom] = useState('');
  const [stage, setStage] = useState<Stage>('form');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isCustomRoom = room === 'Something else…';
  const finalRoom = isCustomRoom ? customRoom.trim() : room;
  const canSubmit =
    !isSubmitting && text.trim().length > 0 && (!isCustomRoom || customRoom.trim().length > 0);

  const submit = async () => {
    if (!canSubmit) return;
    // Crisis language is checked here, before addPost is ever called — so a
    // crisis draft never reaches the database at all, matching the
    // prototype's behaviour exactly.
    if (type === 'burden' && CRISIS_TERMS.some((t) => text.toLowerCase().includes(t))) {
      setStage('crisis');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await addPost({
        type,
        room: type === 'burden' ? finalRoom : 'Small wins',
        text: text.trim(),
      });
      setStage('posted');
    } catch (err) {
      console.error('[compose] addPost failed', err);
      setSubmitError(err instanceof Error ? err.message : 'Could not post. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const finish = () => router.back();

  if (stage === 'crisis') {
    return <CrisisScreen onBackToDraft={() => setStage('form')} />;
  }

  if (stage === 'posted') {
    return <PostedScreen type={type} room={finalRoom} onDone={finish} />;
  }

  return (
    <ComposeForm
      pseudonym={profile?.pseudonym ?? '…'}
      type={type}
      onChangeType={setType}
      text={text}
      onChangeText={setText}
      room={room}
      onChangeRoom={setRoom}
      customRoom={customRoom}
      onChangeCustomRoom={setCustomRoom}
      isCustomRoom={isCustomRoom}
      canSubmit={canSubmit}
      isSubmitting={isSubmitting}
      submitError={submitError}
      onSubmit={submit}
      onCancel={finish}
    />
  );
}

type ComposeFormProps = {
  pseudonym: string;
  type: PostType;
  onChangeType: (type: PostType) => void;
  text: string;
  onChangeText: (text: string) => void;
  room: string;
  onChangeRoom: (room: string) => void;
  customRoom: string;
  onChangeCustomRoom: (room: string) => void;
  isCustomRoom: boolean;
  canSubmit: boolean;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: () => void;
  onCancel: () => void;
};

function ComposeForm({
  pseudonym,
  type,
  onChangeType,
  text,
  onChangeText,
  room,
  onChangeRoom,
  customRoom,
  onChangeCustomRoom,
  isCustomRoom,
  canSubmit,
  isSubmitting,
  submitError,
  onSubmit,
  onCancel,
}: ComposeFormProps) {
  const theme = useTheme();
  const isGratitude = type === 'gratitude';
  const accent = isGratitude ? theme.gold : theme.primary;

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
            <Pressable onPress={onCancel} hitSlop={8} style={styles.cancelBtn}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                ← Cancel
              </ThemedText>
            </Pressable>

            <View style={[styles.typeToggle, { backgroundColor: theme.backgroundSelected }]}>
              <Pressable
                onPress={() => onChangeType('burden')}
                style={[styles.typeBtn, !isGratitude && { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="smallBold" themeColor={!isGratitude ? 'primary' : 'textSecondary'}>
                  Share a burden
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={() => onChangeType('gratitude')}
                style={[styles.typeBtn, isGratitude && { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="smallBold" themeColor={isGratitude ? 'gold' : 'textSecondary'}>
                  ✨ Share gratitude
                </ThemedText>
              </Pressable>
            </View>

            <ThemedText style={styles.heading}>
              {isGratitude ? 'Pass some light along' : 'Put it down for a while'}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.subtext}>
              {isGratitude ? (
                'A small win, a kind moment, something that got you through. Gratitude posts give everyone else a breather.'
              ) : (
                <>
                  You'll post as <ThemedText type="smallBold" themeColor="primary">{pseudonym}</ThemedText> —
                  never your real name. Your words fade in 30 days.
                </>
              )}
            </ThemedText>

            {!isGratitude && (
              <>
                <ThemedText type="small" themeColor="textSecondary" style={styles.fieldLabel}>
                  CHOOSE A ROOM
                </ThemedText>
                <View style={styles.roomRow}>
                  {BURDEN_ROOMS.map((r) => {
                    const active = room === r;
                    return (
                      <Pressable
                        key={r}
                        onPress={() => onChangeRoom(r)}
                        style={[
                          styles.roomChip,
                          { borderColor: theme.cardBorder },
                          active && { borderColor: theme.primary, backgroundColor: theme.backgroundSelected },
                        ]}>
                        <ThemedText type="smallBold" themeColor={active ? 'primary' : 'textSecondary'}>
                          {r}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
                {isCustomRoom && (
                  <TextInput
                    style={[styles.customInput, { borderColor: theme.cardBorder, color: theme.text }]}
                    placeholder="Name what you're carrying (e.g. caring for a parent)"
                    placeholderTextColor={theme.textSecondary}
                    value={customRoom}
                    onChangeText={onChangeCustomRoom}
                    maxLength={30}
                  />
                )}
              </>
            )}

            <TextInput
              style={[
                styles.textarea,
                {
                  borderColor: isGratitude ? theme.gold : theme.cardBorder,
                  color: theme.text,
                  backgroundColor: isGratitude ? theme.backgroundSelected : theme.backgroundElement,
                },
              ]}
              placeholder={isGratitude ? "What's one good thing?" : 'What are you carrying?'}
              placeholderTextColor={theme.textSecondary}
              value={text}
              onChangeText={onChangeText}
              maxLength={1000}
              multiline
              textAlignVertical="top"
            />
            <ThemedText type="small" themeColor="textSecondary" style={styles.charCount}>
              {text.length}/1000
            </ThemedText>

            {submitError && (
              <ThemedText type="small" themeColor="gold" style={styles.errorText}>
                {submitError}
              </ThemedText>
            )}

            <Pressable
              onPress={onSubmit}
              disabled={!canSubmit}
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: accent, opacity: canSubmit ? (pressed ? 0.85 : 1) : 0.4 },
              ]}>
              <Text style={styles.submitBtnText}>
                {isSubmitting ? 'Sharing…' : `Share as ${pseudonym}`}
              </Text>
            </Pressable>

            <ThemedText type="small" themeColor="textSecondary" style={styles.footnote}>
              Every post is gently reviewed before it appears, to keep this space kind.
            </ThemedText>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

function CrisisScreen({ onBackToDraft }: { onBackToDraft: () => void }) {
  const theme = useTheme();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View
            style={[styles.crisisCard, { borderColor: theme.gold, backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="smallBold" themeColor="gold" style={styles.crisisEyebrow}>
              BEFORE THIS GOES ANYWHERE
            </ThemedText>
            <ThemedText style={styles.crisisHeading}>
              It sounds like you might be carrying more than this feed should hold. You deserve real
              support from a real person, right now if you want it.
            </ThemedText>

            <Pressable
              onPress={() => Linking.openURL('tel:116123')}
              style={[styles.crisisPrimary, { backgroundColor: theme.gold }]}>
              <Text style={styles.crisisPrimaryText}>
                Talk to someone now — Samaritans, 116 123 (free, 24/7)
              </Text>
            </Pressable>
            <Pressable
              onPress={() => Linking.openURL('sms:85258?body=SHOUT')}
              style={[
                styles.crisisSecondary,
                { borderColor: theme.gold, backgroundColor: theme.backgroundSelected },
              ]}>
              <ThemedText type="smallBold" themeColor="gold">
                Text SHOUT to 85258
              </ThemedText>
            </Pressable>

            <ThemedText type="small" themeColor="textSecondary" style={styles.crisisFoot}>
              Your words haven't been posted. You can edit them, save them privately, or come back any
              time.
            </ThemedText>

            <Pressable onPress={onBackToDraft} style={styles.ghostBtn}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                Go back to my draft
              </ThemedText>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function PostedScreen({ type, room, onDone }: { type: PostType; room: string; onDone: () => void }) {
  const theme = useTheme();
  const isGratitude = type === 'gratitude';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.postedWrap}>
          <View
            style={[
              styles.postedCard,
              { backgroundColor: theme.backgroundElement, borderColor: theme.cardBorder },
            ]}>
            <ThemedText style={styles.heading}>
              {isGratitude ? 'You just made today lighter' : "It's out of your hands now"}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.subtext}>
              {isGratitude ? (
                'Your gratitude will appear between heavier posts, giving strangers a moment to breathe.'
              ) : (
                <>
                  Live in <ThemedText type="smallBold">{room}</ThemedText>. We'll bundle every hug into one
                  gentle nudge.
                </>
              )}
            </ThemedText>
            {!isGratitude && (
              <ThemedText type="smallBold" themeColor="success" style={styles.echoLine}>
                4 people are carrying something similar today.
              </ThemedText>
            )}
            <Pressable
              onPress={onDone}
              style={[styles.submitBtn, styles.postedBtn, { backgroundColor: theme.primary }]}>
              <Text style={styles.submitBtnText}>Back to today</Text>
            </Pressable>
          </View>
        </View>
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
  scrollContent: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.four,
    gap: Spacing.two,
  },
  cancelBtn: {
    paddingVertical: Spacing.two,
    alignSelf: 'flex-start',
  },
  typeToggle: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: Spacing.half,
    gap: Spacing.half,
  },
  typeBtn: {
    flex: 1,
    borderRadius: 999,
    paddingVertical: Spacing.two + 3,
    alignItems: 'center',
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: Spacing.two,
  },
  subtext: {
    fontSize: 14.5,
    lineHeight: 21,
  },
  fieldLabel: {
    fontSize: 11,
    letterSpacing: 1,
    marginTop: Spacing.two,
  },
  roomRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  roomChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  customInput: {
    borderWidth: 1,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 14.5,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: Spacing.five,
    padding: Spacing.three,
    minHeight: 150,
    fontSize: 16,
    lineHeight: 24,
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' }),
    marginTop: Spacing.one,
  },
  charCount: {
    textAlign: 'right',
    fontSize: 11.5,
  },
  submitBtn: {
    borderRadius: 999,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    marginTop: Spacing.one,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  footnote: {
    textAlign: 'center',
    fontSize: 12,
  },
  errorText: {
    textAlign: 'center',
    fontSize: 12.5,
  },
  crisisCard: {
    borderWidth: 1.5,
    borderRadius: Spacing.five,
    padding: Spacing.four,
    gap: Spacing.three,
    marginTop: Spacing.four,
  },
  crisisEyebrow: {
    fontSize: 11,
    letterSpacing: 1,
  },
  crisisHeading: {
    fontSize: 19,
    fontWeight: '600',
    lineHeight: 26,
  },
  crisisPrimary: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  crisisPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  crisisSecondary: {
    borderWidth: 1,
    borderRadius: Spacing.three,
    padding: Spacing.three,
    alignItems: 'flex-start',
  },
  crisisFoot: {
    fontSize: 13,
    lineHeight: 19,
  },
  ghostBtn: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.two,
  },
  postedWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  postedCard: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: Spacing.five,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  echoLine: {
    fontSize: 13.5,
  },
  postedBtn: {
    width: '100%',
    marginTop: Spacing.three,
  },
});
