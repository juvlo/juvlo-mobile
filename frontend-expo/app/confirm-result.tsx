import React, {useEffect, useState} from 'react';
import {Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useActiveSession} from '../src/context/ActiveSessionContext';
import {useAuth} from '../src/context/AuthContext';
import {useConfirmTimer, formatCountdown} from '../src/hooks/useConfirmTimer';
import {colors, fonts, fontSizes, spacing, radii} from '../src/theme';

async function parseApiResponse(res: Response) {
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch {}
  return {json, text};
}

export default function ConfirmResultScreen() {
  const {activeSession} = useActiveSession();
  const {token} = useAuth();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  const [submitting, setSubmitting] = useState(false);

  // Guard: only non-host players on a CLOSED session belong here
  useEffect(() => {
    if (!activeSession) { router.replace('/'); return; }
    if (activeSession.role === 'host') { router.replace('/result-status'); return; }
    if (activeSession.session.status !== 'CLOSED') { router.replace('/game-detail'); return; }
  }, [activeSession]);

  const hasResponded = activeSession?.session.myRecord?.confirmed || activeSession?.session.myRecord?.disputed;

  if (!activeSession || activeSession.role === 'host' || activeSession.session.status !== 'CLOSED') {
    return null;
  }

  const {session} = activeSession;
  const {gameResult, myRecord} = session;

  // No result logged yet — waiting for host
  if (!gameResult) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => router.dismissAll()}>
            <Ionicons name="chevron-back" size={22} color={colors.accentDark} />
          </Pressable>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.waitingContainer}>
          <Ionicons name="hourglass-outline" size={48} color={colors.muted} />
          <Text style={styles.waitingTitle}>Game Ended</Text>
          <Text style={styles.waitingText}>
            Waiting for the host to declare a winner…
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const secondsLeft = useConfirmTimer(!hasResponded ? gameResult.autoConfirmAt : null);
  const isLowTime = secondsLeft <= 60 && secondsLeft > 0;

  const handleConfirm = async (approved: boolean) => {
    Alert.alert(
      approved ? 'Confirm Result' : 'Dispute Result',
      approved
        ? `Confirm that ${gameResult.winnerName} won?`
        : 'Are you sure you want to dispute this result?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: approved ? 'Confirm' : 'Dispute',
          style: approved ? 'default' : 'destructive',
          onPress: async () => {
            setSubmitting(true);
            try {
              const res = await fetch(`${apiUrl}/api/sessions/${session.id}/confirm`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
                body: JSON.stringify({approved}),
              });
              const {json, text} = await parseApiResponse(res);
              if (!res.ok) {
                Alert.alert('Error', json?.message || text.slice(0, 200));
              }
              // Navigation to /game-over is driven by session-result-finalized in ActiveSessionContext
            } catch (e: any) {
              Alert.alert('Error', e.message);
            } finally {
              setSubmitting(false);
            }
          },
        },
      ],
    );
  };

  const isWin = myRecord?.result === 'WIN';
  const confirmed = gameResult.confirmed;
  const total = gameResult.total;
  const pending = total - confirmed - (session.participantRecords?.filter(r => r.disputed).length ?? 0);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header with back button */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.dismissAll()}>
          <Ionicons name="chevron-back" size={22} color={colors.accentDark} />
        </Pressable>
        <Text style={styles.headerTitle}>Confirm Result</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Winner banner */}
      <View style={styles.heroBanner}>
        <Text style={styles.heroEmoji}>🏆</Text>
        <Text style={styles.winnerLabel}>{gameResult.winnerName} won!</Text>
        <Text style={styles.gameTitle}>{session.title}</Text>
      </View>

      <View style={styles.body}>
        {/* My result badge */}
        {myRecord && (
          <View style={[styles.myResultCard, isWin ? styles.myResultWin : styles.myResultLoss]}>
            <Text style={styles.myResultEmoji}>{isWin ? '🎉' : '😔'}</Text>
            <View>
              <Text style={styles.myResultLabel}>Your Result</Text>
              <Text style={[styles.myResultValue, isWin ? styles.myResultValueWin : styles.myResultValueLoss]}>
                {isWin ? 'You Won!' : 'You Lost'}
              </Text>
            </View>
          </View>
        )}

        {!hasResponded ? (
          <>
            {/* Countdown timer */}
            <View style={[styles.timerRow, isLowTime && styles.timerRowUrgent]}>
              <Ionicons
                name="timer-outline"
                size={16}
                color={isLowTime ? colors.red : colors.muted}
              />
              <Text style={[styles.timerText, isLowTime && styles.timerTextUrgent]}>
                {secondsLeft > 0
                  ? `Auto-confirmed in ${formatCountdown(secondsLeft)} if you don't vote`
                  : 'Your vote has been auto-confirmed'}
              </Text>
            </View>

            <Text style={styles.promptText}>Do you agree with this result?</Text>
            <View style={styles.btnRow}>
              <Pressable
                style={[styles.confirmBtn, submitting && styles.btnDisabled]}
                onPress={() => handleConfirm(true)}
                disabled={submitting}>
                <Ionicons name="checkmark-circle-outline" size={20} color={colors.white} />
                <Text style={styles.confirmBtnText}>Confirm</Text>
              </Pressable>
              <Pressable
                style={[styles.disputeBtn, submitting && styles.btnDisabled]}
                onPress={() => handleConfirm(false)}
                disabled={submitting}>
                <Ionicons name="close-circle-outline" size={20} color={colors.red} />
                <Text style={styles.disputeBtnText}>Dispute</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={[styles.respondedCard, myRecord?.disputed && styles.respondedDisputed]}>
            <Ionicons
              name={myRecord?.disputed ? 'close-circle' : 'checkmark-circle'}
              size={24}
              color={myRecord?.disputed ? colors.red : colors.accent}
            />
            <View>
              <Text style={styles.respondedTitle}>
                {myRecord?.disputed ? 'You disputed this result' : 'You confirmed this result'}
              </Text>
              {pending > 0 && (
                <Text style={styles.respondedSub}>
                  Waiting for {pending} more player{pending !== 1 ? 's' : ''}…
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Confirmation progress */}
        <View style={styles.progressRow}>
          <Ionicons name="people-outline" size={16} color={colors.muted} />
          <Text style={styles.progressText}>
            {confirmed} of {total} players confirmed
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    flex: 1,
    fontFamily: fonts.serif,
    fontSize: fontSizes.xl,
    color: colors.accentDark,
    textAlign: 'center',
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 36,
  },
  heroBanner: {
    alignItems: 'center',
    paddingVertical: spacing.xl + spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: '#fef9ec',
    borderBottomWidth: 1.5,
    borderBottomColor: colors.amber,
  },
  heroEmoji: {
    fontSize: 56,
    marginBottom: spacing.sm,
  },
  winnerLabel: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.xxl + 2,
    color: colors.accentDark,
    textAlign: 'center',
  },
  gameTitle: {
    fontSize: fontSizes.md,
    color: colors.muted,
    marginTop: spacing.xs,
  },
  body: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  myResultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.xl,
    borderWidth: 1.5,
  },
  myResultWin: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accent,
  },
  myResultLoss: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  myResultEmoji: {
    fontSize: 32,
  },
  myResultLabel: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  myResultValue: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.xl,
    marginTop: 2,
  },
  myResultValueWin: {
    color: colors.accent,
  },
  myResultValueLoss: {
    color: colors.red,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timerRowUrgent: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  timerText: {
    fontSize: fontSizes.sm,
    color: colors.muted,
    fontWeight: '500',
    flex: 1,
  },
  timerTextUrgent: {
    color: colors.red,
  },
  promptText: {
    fontSize: fontSizes.md,
    color: colors.text2,
    textAlign: 'center',
    fontWeight: '500',
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  confirmBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radii.lg,
    paddingVertical: spacing.md + 2,
  },
  confirmBtnText: {
    color: colors.white,
    fontSize: fontSizes.md,
    fontWeight: '700',
  },
  disputeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.red,
    paddingVertical: spacing.md + 2,
  },
  disputeBtnText: {
    color: colors.red,
    fontSize: fontSizes.md,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.4,
  },
  respondedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.xl,
    backgroundColor: colors.accentLight,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  respondedDisputed: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  respondedTitle: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.accentDark,
  },
  respondedSub: {
    fontSize: fontSizes.sm,
    color: colors.muted,
    marginTop: 2,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  progressText: {
    fontSize: fontSizes.sm,
    color: colors.muted,
    fontWeight: '500',
  },
  waitingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.lg,
  },
  waitingTitle: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.xxl,
    color: colors.accentDark,
  },
  waitingText: {
    fontSize: fontSizes.md,
    color: colors.muted,
    textAlign: 'center',
  },
});
