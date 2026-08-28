import React, {useEffect, useMemo} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useActiveSession} from '../src/context/ActiveSessionContext';
import {useAuth} from '../src/context/AuthContext';
import {useConfirmTimer, formatCountdown} from '../src/hooks/useConfirmTimer';
import {useColors, Colors, fonts, fontSizes, spacing, radii} from '../src/theme';

type ConfirmStatus = 'CONFIRMED' | 'DISPUTED' | 'PENDING';

function getStatus(
  profileId: number,
  records: {profileId: number; confirmed: boolean; disputed: boolean}[],
): ConfirmStatus {
  const r = records.find(r => r.profileId === profileId);
  if (!r) return 'PENDING';
  if (r.disputed) return 'DISPUTED';
  if (r.confirmed) return 'CONFIRMED';
  return 'PENDING';
}

function makeStyles(c: Colors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: c.surface},
    screenBody: {flex: 1, backgroundColor: c.bg},
    loader: {flex: 1},

    // Header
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
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 18,
      backgroundColor: c.surface2,
    },
    headerTitle: {
      fontSize: fontSizes.lg,
      fontWeight: '700',
      color: c.text,
      fontFamily: fonts.sans,
    },
    headerSpacer: {width: 36},

    scroll: {paddingBottom: 48},

    // Winner card
    winnerCard: {
      margin: 20,
      marginBottom: 12,
      padding: 20,
      borderRadius: 20,
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.amber,
      shadowColor: c.amber,
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 3,
    },
    winnerTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    winnerIconCircle: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: c.amberLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    winnerEmoji: {fontSize: 26},
    winnerMeta: {flex: 1},
    winnerLabel: {
      fontSize: fontSizes.xs,
      fontWeight: '700',
      color: c.amber,
      textTransform: 'uppercase',
      letterSpacing: 1,
      fontFamily: fonts.sans,
    },
    winnerName: {
      fontSize: fontSizes.xl,
      fontWeight: '800',
      color: c.text,
      fontFamily: fonts.sans,
      marginTop: 2,
    },
    winnerSub: {
      fontSize: fontSizes.sm,
      color: c.muted,
      fontFamily: fonts.sans,
      marginTop: 1,
    },

    // Chips row
    chipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginHorizontal: 20,
      marginBottom: 10,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 99,
    },
    chipText: {
      fontSize: fontSizes.sm,
      fontWeight: '700',
      fontFamily: fonts.sans,
    },
    chipConfirmed: {backgroundColor: c.accentLight},
    chipConfirmedText: {color: c.accent},
    chipDisputed: {backgroundColor: c.redLight},
    chipDisputedText: {color: c.red},
    chipPending: {
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.border,
    },
    chipPendingText: {color: c.muted},

    // Timer
    timerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginHorizontal: 20,
      marginBottom: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.border,
    },
    timerRowUrgent: {
      backgroundColor: c.redLight,
      borderColor: c.red,
    },
    timerText: {
      flex: 1,
      fontSize: fontSizes.sm,
      fontWeight: '500',
      color: c.muted,
      fontFamily: fonts.sans,
    },
    timerTextUrgent: {color: c.red},

    // Players section
    sectionCard: {
      marginHorizontal: 20,
      borderRadius: 20,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      overflow: 'hidden',
    },
    sectionHeader: {
      paddingHorizontal: 16,
      paddingTop: 14,
      paddingBottom: 8,
    },
    sectionLabel: {
      fontSize: fontSizes.xs,
      fontWeight: '700',
      color: c.muted,
      textTransform: 'uppercase',
      letterSpacing: 1,
      fontFamily: fonts.sans,
    },
    playerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    avatarCircle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontSize: fontSizes.md,
      fontWeight: '700',
      color: c.accent,
      fontFamily: fonts.sans,
    },
    playerInfo: {flex: 1},
    playerName: {
      fontSize: fontSizes.body,
      fontWeight: '600',
      color: c.text,
      fontFamily: fonts.sans,
    },
    playerSub: {
      fontSize: fontSizes.xs,
      color: c.muted,
      fontFamily: fonts.sans,
      marginTop: 1,
    },
    trophyIcon: {marginRight: 2},

    // Status badges
    badge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 99,
    },
    badgeText: {
      fontSize: fontSizes.xs,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.4,
      fontFamily: fonts.sans,
    },
    badgeConfirmed: {backgroundColor: c.accentLight},
    badgeConfirmedText: {color: c.accent},
    badgeDisputed: {backgroundColor: c.redLight},
    badgeDisputedText: {color: c.red},
    badgePending: {backgroundColor: c.surface2, borderWidth: 1, borderColor: c.border},
    badgePendingText: {color: c.muted},
    badgeHost: {backgroundColor: c.amberLight},
    badgeHostText: {color: c.amber},
  });
}

export default function ResultStatusScreen() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const {activeSession} = useActiveSession();
  const {profile} = useAuth();

  useEffect(() => {
    if (!activeSession) return; // null means session was finalized — onResultFinalized owns navigation
    if (activeSession.role !== 'host') { router.replace('/game-detail'); return; }
    if (activeSession.session.status !== 'CLOSED') { router.replace('/game-detail'); return; }
  }, [activeSession]);

  const secondsLeft = useConfirmTimer(activeSession?.session.gameResult?.autoConfirmAt ?? null);

  if (!activeSession || activeSession.role !== 'host' || activeSession.session.status !== 'CLOSED') {
    return null;
  }

  const {session} = activeSession;
  const gameResult = session.gameResult;

  if (!gameResult) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ActivityIndicator style={styles.loader} color={c.accent} size="large" />
      </SafeAreaView>
    );
  }

  const {participants} = session;
  const participantRecords = session.participantRecords ?? [];
  const hostId = session.host.id;
  const isUrgent = secondsLeft <= 60 && secondsLeft > 0;

  const nonHostRecords = participantRecords.filter(r => r.profileId !== hostId);
  const nonHostConfirmed = nonHostRecords.filter(r => r.confirmed && !r.disputed).length;
  const disputed = nonHostRecords.filter(r => r.disputed).length;
  const pending = nonHostRecords.length - nonHostConfirmed - disputed;

  function StatusBadge({status}: {status: ConfirmStatus}) {
    if (status === 'CONFIRMED') return (
      <View style={[styles.badge, styles.badgeConfirmed]}>
        <Text style={[styles.badgeText, styles.badgeConfirmedText]}>Confirmed</Text>
      </View>
    );
    if (status === 'DISPUTED') return (
      <View style={[styles.badge, styles.badgeDisputed]}>
        <Text style={[styles.badgeText, styles.badgeDisputedText]}>Disputed</Text>
      </View>
    );
    return (
      <View style={[styles.badge, styles.badgePending]}>
        <Text style={[styles.badgeText, styles.badgePendingText]}>Pending</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.dismissAll()}>
          <Ionicons name="chevron-back" size={20} color={c.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Result Status</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.screenBody}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        {/* Winner card */}
        <View style={styles.winnerCard}>
          <View style={styles.winnerTop}>
            <View style={styles.winnerIconCircle}>
              <Text style={styles.winnerEmoji}>🏆</Text>
            </View>
            <View style={styles.winnerMeta}>
              <Text style={styles.winnerLabel}>Winner</Text>
              <Text style={styles.winnerName}>{gameResult.winnerName}</Text>
              <Text style={styles.winnerSub}>{session.title}</Text>
            </View>
          </View>
        </View>

        {/* Count chips */}
        <View style={styles.chipsRow}>
          <View style={[styles.chip, styles.chipConfirmed]}>
            <Ionicons name="checkmark-circle" size={13} color={c.accent} />
            <Text style={[styles.chipText, styles.chipConfirmedText]}>{nonHostConfirmed} Confirmed</Text>
          </View>
          {disputed > 0 && (
            <View style={[styles.chip, styles.chipDisputed]}>
              <Ionicons name="close-circle" size={13} color={c.red} />
              <Text style={[styles.chipText, styles.chipDisputedText]}>{disputed} Disputed</Text>
            </View>
          )}
          {pending > 0 && (
            <View style={[styles.chip, styles.chipPending]}>
              <Ionicons name="hourglass-outline" size={13} color={c.muted} />
              <Text style={[styles.chipText, styles.chipPendingText]}>{pending} Pending</Text>
            </View>
          )}
        </View>

        {/* Timer */}
        <View style={[styles.timerRow, isUrgent && styles.timerRowUrgent]}>
          <Ionicons
            name={secondsLeft > 0 ? 'timer-outline' : 'checkmark-circle-outline'}
            size={14}
            color={isUrgent ? c.red : secondsLeft <= 0 ? c.accent : c.muted}
          />
          <Text style={[styles.timerText, isUrgent && styles.timerTextUrgent]}>
            {secondsLeft > 0
              ? `Players have ${formatCountdown(secondsLeft)} to vote — unvoted will be auto-confirmed`
              : 'Voting window closed — pending votes auto-confirmed'}
          </Text>
        </View>

        {/* Player list */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>Players</Text>
          </View>
          {participants.map(p => {
            const isHost = p.profile.id === hostId;
            const isWinner = p.profile.id === gameResult.winnerId;
            const status = getStatus(p.profile.id, participantRecords);
            return (
              <View key={p.profile.id} style={styles.playerRow}>
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>{p.profile.userName[0].toUpperCase()}</Text>
                </View>
                <View style={styles.playerInfo}>
                  <Text style={styles.playerName}>{p.profile.userName}</Text>
                  {isHost && <Text style={styles.playerSub}>Host · auto-confirmed</Text>}
                </View>
                {isWinner && (
                  <Ionicons name="trophy" size={15} color={c.amber} style={styles.trophyIcon} />
                )}
                {isHost ? (
                  <View style={[styles.badge, styles.badgeHost]}>
                    <Text style={[styles.badgeText, styles.badgeHostText]}>Host</Text>
                  </View>
                ) : (
                  <StatusBadge status={status} />
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
