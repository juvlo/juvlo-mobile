import React, {useEffect} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useActiveSession} from '../src/context/ActiveSessionContext';
import {useAuth} from '../src/context/AuthContext';
import {useConfirmTimer, formatCountdown} from '../src/hooks/useConfirmTimer';
import {colors, fonts, fontSizes, spacing, radii} from '../src/theme';

type ConfirmStatus = 'CONFIRMED' | 'DISPUTED' | 'PENDING';

function getStatus(profileId: number, participantRecords: {profileId: number; confirmed: boolean; disputed: boolean}[]): ConfirmStatus {
  const record = participantRecords.find(r => r.profileId === profileId);
  if (!record) return 'PENDING';
  if (record.disputed) return 'DISPUTED';
  if (record.confirmed) return 'CONFIRMED';
  return 'PENDING';
}

export default function ResultStatusScreen() {
  const {activeSession} = useActiveSession();
  const {profile} = useAuth();

  // Guard: only the host on a CLOSED session belongs here.
  // Do NOT redirect when gameResult is missing — that's a transient race while
  // the context refresh catches up after session-winner-logged. Show a spinner instead.
  useEffect(() => {
    if (!activeSession) { router.replace('/'); return; }
    if (activeSession.role !== 'host') { router.replace('/game-detail'); return; }
    if (activeSession.session.status !== 'CLOSED') { router.replace('/game-detail'); return; }
  }, [activeSession]);

  // Called unconditionally — hook always runs, returns 0 when gameResult isn't loaded yet
  const secondsLeft = useConfirmTimer(activeSession?.session.gameResult?.autoConfirmAt ?? null);

  if (!activeSession || activeSession.role !== 'host' || activeSession.session.status !== 'CLOSED') {
    return null;
  }

  // Refresh hasn't caught up yet after session-winner-logged — hold here
  if (!activeSession.session.gameResult) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ActivityIndicator style={styles.loader} color={colors.accent} size="large" />
      </SafeAreaView>
    );
  }

  const {session} = activeSession;
  const {gameResult, participants} = session;
  const participantRecords = session.participantRecords ?? [];
  const hostId = session.host.id;
  const isUrgent = secondsLeft <= 60 && secondsLeft > 0;
  const confirmed = gameResult.confirmed;
  const disputed = participantRecords.filter(r => r.disputed).length;
  // Host is auto-confirmed and excluded from the "pending" tally shown to users
  const nonHostTotal = gameResult.total - (participantRecords.some(r => r.profileId === hostId) ? 1 : 0);
  const nonHostConfirmed = participantRecords.filter(r => r.profileId !== hostId && r.confirmed && !r.disputed).length;
  const pending = nonHostTotal - nonHostConfirmed - disputed;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.dismissAll()}>
          <Ionicons name="chevron-back" size={22} color={colors.accentDark} />
        </Pressable>
        <Text style={styles.headerTitle}>Result Status</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Winner banner */}
        <View style={styles.winnerBanner}>
          <Text style={styles.winnerEmoji}>🏆</Text>
          <View style={styles.winnerInfo}>
            <Text style={styles.winnerLabel}>Winner</Text>
            <Text style={styles.winnerName}>{gameResult.winnerName}</Text>
          </View>
        </View>

        {/* Count chips */}
        <View style={styles.countRow}>
          <View style={[styles.countChip, styles.countChipConfirmed]}>
            <Ionicons name="checkmark-circle" size={14} color={colors.accent} />
            <Text style={[styles.countText, styles.countTextConfirmed]}>{nonHostConfirmed} Confirmed</Text>
          </View>
          {disputed > 0 && (
            <View style={[styles.countChip, styles.countChipDisputed]}>
              <Ionicons name="close-circle" size={14} color={colors.red} />
              <Text style={[styles.countText, styles.countTextDisputed]}>{disputed} Disputed</Text>
            </View>
          )}
          {pending > 0 && (
            <View style={[styles.countChip, styles.countChipPending]}>
              <Ionicons name="hourglass-outline" size={14} color={colors.muted} />
              <Text style={[styles.countText, styles.countTextPending]}>{pending} Pending</Text>
            </View>
          )}
        </View>

        {/* Countdown for host — how long players have left to vote */}
        {secondsLeft > 0 ? (
          <View style={[styles.timerRow, isUrgent && styles.timerRowUrgent]}>
            <Ionicons name="timer-outline" size={14} color={isUrgent ? colors.red : colors.muted} />
            <Text style={[styles.timerText, isUrgent && styles.timerTextUrgent]}>
              Players have {formatCountdown(secondsLeft)} to vote — unvoted will be auto-confirmed
            </Text>
          </View>
        ) : (
          <View style={styles.timerRow}>
            <Ionicons name="checkmark-circle-outline" size={14} color={colors.accent} />
            <Text style={styles.timerText}>Voting window closed — pending votes auto-confirmed</Text>
          </View>
        )}

        {/* Per-player statuses */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Players</Text>
          {participants.map(p => {
            const isHost = p.profile.id === hostId;
            const isWinner = p.profile.id === gameResult.winnerId;
            const status = getStatus(p.profile.id, participantRecords);
            return (
              <View key={p.profile.id} style={styles.playerRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{p.profile.userName[0].toUpperCase()}</Text>
                </View>
                <View style={styles.playerInfo}>
                  <Text style={styles.playerName}>{p.profile.userName}</Text>
                  {isHost && (
                    <Text style={styles.playerSub}>Host • auto-confirmed</Text>
                  )}
                </View>
                {isWinner && (
                  <Ionicons name="trophy" size={16} color={colors.amber} style={styles.trophyIcon} />
                )}
                {isHost
                  ? <HostBadge />
                  : <StatusBadge status={status} />
                }
              </View>
            );
          })}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

function HostBadge() {
  return (
    <View style={[statusStyles.badge, statusStyles.host]}>
      <Text style={[statusStyles.text, statusStyles.hostText]}>Host</Text>
    </View>
  );
}

function StatusBadge({status}: {status: ConfirmStatus}) {
  if (status === 'CONFIRMED') {
    return (
      <View style={[statusStyles.badge, statusStyles.confirmed]}>
        <Text style={[statusStyles.text, statusStyles.confirmedText]}>Confirmed</Text>
      </View>
    );
  }
  if (status === 'DISPUTED') {
    return (
      <View style={[statusStyles.badge, statusStyles.disputed]}>
        <Text style={[statusStyles.text, statusStyles.disputedText]}>Disputed</Text>
      </View>
    );
  }
  return (
    <View style={[statusStyles.badge, statusStyles.pending]}>
      <Text style={[statusStyles.text, statusStyles.pendingText]}>Pending</Text>
    </View>
  );
}

const statusStyles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  text: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  confirmed: {backgroundColor: colors.accentLight},
  confirmedText: {color: colors.accent},
  disputed: {backgroundColor: '#fee2e2'},
  disputedText: {color: colors.red},
  pending: {backgroundColor: colors.surface2},
  pendingText: {color: colors.muted},
  host: {backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border},
  hostText: {color: colors.muted},
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  loader: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.xl,
    color: colors.accentDark,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPlaceholder: {
    width: 36,
  },
  scroll: {
    paddingBottom: spacing.huge,
  },
  winnerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    margin: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.lg,
    backgroundColor: '#fef9ec',
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.amber,
  },
  winnerEmoji: {
    fontSize: 36,
  },
  winnerInfo: {
    flex: 1,
  },
  winnerLabel: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  winnerName: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.xxl,
    color: colors.accentDark,
    marginTop: 2,
  },
  countRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  countChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  countChipConfirmed: {backgroundColor: colors.accentLight},
  countChipDisputed: {backgroundColor: '#fee2e2'},
  countChipPending: {backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border},
  countText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  countTextConfirmed: {color: colors.accent},
  countTextDisputed: {color: colors.red},
  countTextPending: {color: colors.muted},
  section: {
    margin: spacing.lg,
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  sectionLabel: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.md,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.accent,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: fontSizes.md,
    fontWeight: '500',
    color: colors.text,
  },
  playerSub: {
    fontSize: fontSizes.xs,
    color: colors.muted,
    marginTop: 1,
  },
  trophyIcon: {
    marginRight: 2,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface2,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timerRowUrgent: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  timerText: {
    flex: 1,
    fontSize: fontSizes.sm,
    color: colors.muted,
    fontWeight: '500',
  },
  timerTextUrgent: {
    color: colors.red,
  },
});
