import React, {useEffect, useMemo, useState} from 'react';
import {Alert, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useActiveSession} from '../src/context/ActiveSessionContext';
import {useAuth} from '../src/context/AuthContext';
import {useConfirmTimer, formatCountdown} from '../src/hooks/useConfirmTimer';
import {useColors, Colors, fonts, fontSizes, spacing, radii} from '../src/theme';

async function parseApiResponse(res: Response) {
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch {}
  return {json, text};
}

function makeStyles(c: Colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.surface,
    },
    screenBody: {
      flex: 1,
      backgroundColor: c.bg,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 14,
      backgroundColor: c.surface,
    },
    backBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: c.surface2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      fontSize: fontSizes.lg,
      fontWeight: '700',
      color: c.text,
      fontFamily: fonts.sans,
    },
    headerSpacer: {
      width: 36,
    },
    scroll: {
      padding: 24,
      gap: 16,
    },
    winnerCard: {
      padding: 16,
      borderRadius: 16,
      backgroundColor: c.amberLight,
      borderWidth: 1,
      borderColor: c.amber,
      marginBottom: 16,
    },
    trophyEmoji: {
      fontSize: 36,
      marginBottom: 4,
    },
    winnerName: {
      fontFamily: fonts.serif,
      fontSize: fontSizes.xl,
      color: c.text,
      fontWeight: '700',
      marginBottom: 2,
    },
    gameTitle: {
      fontSize: fontSizes.sm,
      color: c.muted,
      fontFamily: fonts.sans,
    },
    myResultCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      padding: spacing.lg,
      borderRadius: 16,
      borderWidth: 1.5,
      marginBottom: 0,
    },
    myResultWin: {
      backgroundColor: c.accentLight,
      borderColor: c.accent,
    },
    myResultLoss: {
      backgroundColor: c.redLight,
      borderColor: c.red,
    },
    myResultEmoji: {
      fontSize: 32,
    },
    myResultLabel: {
      fontSize: fontSizes.xs,
      fontWeight: '700',
      color: c.muted,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      fontFamily: fonts.sans,
    },
    myResultValue: {
      fontFamily: fonts.serif,
      fontSize: fontSizes.xl,
      marginTop: 2,
    },
    myResultValueWin: {
      color: c.accent,
    },
    myResultValueLoss: {
      color: c.red,
    },
    timerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: radii.lg,
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.border,
    },
    timerRowUrgent: {
      backgroundColor: c.redLight,
      borderColor: c.red,
    },
    timerText: {
      fontSize: fontSizes.sm,
      color: c.muted,
      fontWeight: '500',
      flex: 1,
      fontFamily: fonts.sans,
    },
    timerTextUrgent: {
      color: c.red,
    },
    promptText: {
      fontSize: fontSizes.body,
      color: c.text,
      textAlign: 'center',
      fontWeight: '500',
      fontFamily: fonts.sans,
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
      backgroundColor: c.accent,
      borderRadius: 18,
      paddingVertical: spacing.md + 2,
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.3,
      shadowRadius: 10,
      elevation: 4,
    },
    confirmBtnText: {
      color: '#ffffff',
      fontSize: fontSizes.body,
      fontWeight: '700',
      fontFamily: fonts.sans,
    },
    disputeBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
      borderRadius: 18,
      borderWidth: 1.5,
      borderColor: c.red,
      backgroundColor: 'transparent',
      paddingVertical: spacing.md + 2,
    },
    disputeBtnText: {
      color: c.red,
      fontSize: fontSizes.body,
      fontWeight: '700',
      fontFamily: fonts.sans,
    },
    btnDisabled: {
      opacity: 0.4,
    },
    respondedCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      padding: spacing.lg,
      borderRadius: 16,
      backgroundColor: c.accentLight,
      borderWidth: 1,
      borderColor: c.accent,
    },
    respondedDisputed: {
      backgroundColor: c.redLight,
      borderColor: c.red,
    },
    respondedTitle: {
      fontSize: fontSizes.body,
      fontWeight: '700',
      color: c.text,
      fontFamily: fonts.sans,
    },
    respondedSub: {
      fontSize: fontSizes.sm,
      color: c.muted,
      marginTop: 2,
      fontFamily: fonts.sans,
    },
    progressRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
    },
    progressText: {
      fontSize: fontSizes.sm,
      color: c.muted,
      fontWeight: '500',
      fontFamily: fonts.sans,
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
      color: c.text,
    },
    waitingText: {
      fontSize: fontSizes.body,
      color: c.muted,
      textAlign: 'center',
      fontFamily: fonts.sans,
    },
  });
}

export default function ConfirmResultScreen() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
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
            <Ionicons name="chevron-back" size={20} color={c.text} />
          </Pressable>
          <View style={styles.headerSpacer} />
        </View>
        <View style={[styles.waitingContainer, styles.screenBody]}>
          <Ionicons name="hourglass-outline" size={48} color={c.muted} />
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
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.dismissAll()}>
          <Ionicons name="chevron-back" size={20} color={c.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Confirm Result</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.screenBody}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        {/* Winner announcement card */}
        <View style={styles.winnerCard}>
          <Text style={styles.trophyEmoji}>🏆</Text>
          <Text style={styles.winnerName}>{gameResult.winnerName} won!</Text>
          <Text style={styles.gameTitle}>{session.title}</Text>
        </View>

        {/* My result card */}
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
                color={isLowTime ? c.red : c.muted}
              />
              <Text style={[styles.timerText, isLowTime && styles.timerTextUrgent]}>
                {secondsLeft > 0
                  ? `Auto-confirmed in ${formatCountdown(secondsLeft)} if you don't vote`
                  : 'Your vote has been auto-confirmed'}
              </Text>
            </View>

            <Text style={styles.promptText}>Do you agree with this result?</Text>

            {/* Confirm + Dispute buttons */}
            <View style={styles.btnRow}>
              <Pressable
                style={[styles.confirmBtn, submitting && styles.btnDisabled]}
                onPress={() => handleConfirm(true)}
                disabled={submitting}>
                <Ionicons name="checkmark-circle-outline" size={20} color="#ffffff" />
                <Text style={styles.confirmBtnText}>Confirm</Text>
              </Pressable>
              <Pressable
                style={[styles.disputeBtn, submitting && styles.btnDisabled]}
                onPress={() => handleConfirm(false)}
                disabled={submitting}>
                <Ionicons name="close-circle-outline" size={20} color={c.red} />
                <Text style={styles.disputeBtnText}>Dispute</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={[styles.respondedCard, myRecord?.disputed && styles.respondedDisputed]}>
            <Ionicons
              name={myRecord?.disputed ? 'close-circle' : 'checkmark-circle'}
              size={24}
              color={myRecord?.disputed ? c.red : c.accent}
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
          <Ionicons name="people-outline" size={16} color={c.muted} />
          <Text style={styles.progressText}>
            {confirmed} of {total} players confirmed
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
