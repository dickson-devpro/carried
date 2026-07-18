import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { REPORT_REASONS } from '@/constants/posts';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ReportSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (reason: string | null) => Promise<void>;
};

export function ReportSheet({ visible, onClose, onSubmit }: ReportSheetProps) {
  const theme = useTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const handleClose = () => {
    onClose();
    // Reset after the close animation, not before — avoids a flash of the
    // picker replacing the confirmation while the modal is still visible.
    setTimeout(() => {
      setConfirmed(false);
      setError(null);
    }, 200);
  };

  const submit = async (reason: string | null) => {
    setIsSubmitting(true);
    setError(null);
    try {
      await onSubmit(reason);
      setConfirmed(true);
    } catch (err) {
      console.error('[report] submit failed', err);
      setError(err instanceof Error ? err.message : 'Could not send that. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <Pressable style={styles.backdrop} onPress={handleClose}>
        <Pressable onPress={(e) => e.stopPropagation()}>
          <ThemedView
            style={[styles.sheet, { backgroundColor: theme.backgroundElement, borderColor: theme.cardBorder }]}>
            {confirmed ? (
              <>
                <ThemedText style={styles.heading}>Thank you.</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.body}>
                  We'll look at this within a day.
                </ThemedText>
                <Pressable
                  onPress={handleClose}
                  style={[styles.doneBtn, { backgroundColor: theme.primary }]}>
                  <ThemedText type="smallBold" style={styles.doneBtnText}>
                    Done
                  </ThemedText>
                </Pressable>
              </>
            ) : (
              <>
                <ThemedText style={styles.heading}>What's wrong?</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.body}>
                  Choosing a reason is optional — either way, we'll look at it.
                </ThemedText>

                {error && (
                  <ThemedText type="small" themeColor="gold" style={styles.error}>
                    {error}
                  </ThemedText>
                )}

                <View style={styles.reasonGrid}>
                  {REPORT_REASONS.map((r) => (
                    <Pressable
                      key={r.value}
                      disabled={isSubmitting}
                      onPress={() => submit(r.value)}
                      style={({ pressed }) => [
                        styles.reasonChip,
                        { borderColor: theme.cardBorder },
                        pressed && styles.pressed,
                      ]}>
                      <ThemedText type="smallBold" themeColor="text">
                        {r.label}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>

                <Pressable
                  disabled={isSubmitting}
                  onPress={() => submit(null)}
                  style={styles.noReasonBtn}>
                  <ThemedText type="smallBold" themeColor="primary">
                    {isSubmitting ? 'Sending…' : 'Report without a reason'}
                  </ThemedText>
                </Pressable>

                <Pressable disabled={isSubmitting} onPress={handleClose} style={styles.cancelBtn}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Cancel
                  </ThemedText>
                </Pressable>
              </>
            )}
          </ThemedView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  sheet: {
    width: '100%',
    maxWidth: 360,
    borderWidth: 1,
    borderRadius: Spacing.five,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  heading: {
    fontSize: 19,
    fontWeight: '700',
  },
  body: {
    lineHeight: 20,
  },
  error: {
    marginTop: Spacing.one,
  },
  reasonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  reasonChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  noReasonBtn: {
    alignSelf: 'flex-start',
    marginTop: Spacing.two,
    paddingVertical: Spacing.one,
  },
  cancelBtn: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.one,
  },
  doneBtn: {
    borderRadius: 999,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  doneBtnText: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
  },
});
