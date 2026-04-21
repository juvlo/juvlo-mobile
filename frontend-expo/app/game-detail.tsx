import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Linking,
  Platform,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useActiveSession} from '../src/context/ActiveSessionContext';
import {useAuth} from '../src/context/AuthContext';
import {colors, fonts, fontSizes, spacing, radii} from '../src/theme';

const GAME_EMOJI: Record<string, string> = {
  catan: '🏝️', poker: '🃏', chess: '♟️', mtg: '⚡',
  'd&d': '🐉', monopoly: '🎩', risk: '🌍',
};

function getEmoji(type: string) {
  const key = type.toLowerCase();
  for (const [k, v] of Object.entries(GAME_EMOJI)) {
    if (key.includes(k)) return v;
  }
  return '🎲';
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

function openMaps(lat: number | null, lng: number | null, address: string) {
  const encoded = encodeURIComponent(address);
  let url: string;
  if (lat !== null && lng !== null) {
    url = Platform.OS === 'ios'
      ? `maps://maps.apple.com/?ll=${lat},${lng}&q=${encoded}`
      : `https://maps.google.com/?q=${lat},${lng}`;
  } else {
    url = `https://maps.google.com/?q=${encoded}`;
  }
  Linking.openURL(url).catch(() => {
    Linking.openURL(`https://maps.google.com/?q=${encoded}`);
  });
}

async function parseApiResponse(res: Response) {
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* non-JSON body */ }
  return {json, text};
}

export default function GameDetailScreen() {
  const {activeSession, refresh} = useActiveSession();
  const {token, profile} = useAuth();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  const [selectedWinnerId, setSelectedWinnerId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!activeSession) {
      const t = setTimeout(() => router.back(), 0);
      return () => clearTimeout(t);
    }
  }, [activeSession]);

  if (!activeSession) return null;

  const {role, session} = activeSession;
  const isInProgress = session.status === 'INPROGRESS';
  const isClosed = session.status === 'CLOSED';
  const emoji = getEmoji(session.type);

  const handleKick = (participantId: number, userName: string) => {
    Alert.alert(
      'Kick Player',
      `Remove ${userName} from the game?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Kick',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(
                `${apiUrl}/api/sessions/${session.id}/participants/${participantId}/kick`,
                {method: 'PATCH', headers: {Authorization: `Bearer ${token}`}},
              );
              const text = await res.text();
              if (!res.ok) {
                let msg = 'Could not kick player';
                try { msg = JSON.parse(text)?.message || msg; } catch {}
                Alert.alert('Error', msg);
              }
              // refresh is handled by the participant-kicked socket event
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  const handleTransferHost = (newHostProfileId: number, userName: string) => {
    Alert.alert(
      'Make Host',
      `Make ${userName} the new host? You will become a regular player.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Make Host',
          onPress: async () => {
            try {
              const res = await fetch(
                `${apiUrl}/api/sessions/${session.id}/transfer-host`,
                {
                  method: 'PATCH',
                  headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
                  body: JSON.stringify({newHostProfileId}),
                },
              );
              const {json, text} = await parseApiResponse(res);
              if (!res.ok) {
                Alert.alert('Error', json?.message || `Could not transfer host: ${text.slice(0, 200)}`);
              }
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  const handleLogResult = async () => {
    if (!selectedWinnerId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${apiUrl}/api/sessions/${session.id}/result`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: `Bearer ${token}`},
        body: JSON.stringify({winnerId: selectedWinnerId}),
      });
      const {json, text} = await parseApiResponse(res);
      if (!res.ok) {
        Alert.alert('Error', json?.message || text.slice(0, 200));
        return;
      }
      setSelectedWinnerId(null);
      refresh();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (approved: boolean) => {
    Alert.alert(
      approved ? 'Confirm Result' : 'Dispute Result',
      approved
        ? 'You agree with the logged result?'
        : 'Are you sure you want to dispute this result?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: approved ? 'Confirm' : 'Dispute',
          style: approved ? 'default' : 'destructive',
          onPress: async () => {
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
              refresh();
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  const handleLeave = () => {
    Alert.alert(
      'Leave Game',
      'Are you sure you want to leave this game?',
      [
        {text: 'No', style: 'cancel'},
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(
                `${apiUrl}/api/sessions/${session.id}/leave`,
                {method: 'POST', headers: {Authorization: `Bearer ${token}`}},
              );
              const {json, text} = await parseApiResponse(res);
              if (!res.ok) {
                Alert.alert('Error', json?.message || `Could not leave: ${text.slice(0, 200)}`);
                return;
              }
              refresh();
              router.back();
            } catch (e: any) {
              Alert.alert('Error', e.message);
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={colors.accentDark} />
        </Pressable>
        <Text style={styles.headerTitle}>Game Details</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.heroRow}>
          <Text style={styles.heroEmoji}>{emoji}</Text>
          <View style={styles.heroText}>
            <Text style={styles.gameTitle}>{session.title}</Text>
            <Text style={styles.gameType}>{session.type}</Text>
          </View>
          <View style={[styles.statusBadge, isInProgress ? styles.statusInProgress : styles.statusOpen]}>
            <Text style={[styles.statusText, isInProgress ? styles.statusTextInProgress : styles.statusTextOpen]}>
              {isInProgress ? 'In Progress' : 'Open'}
            </Text>
          </View>
        </View>

        {/* Metadata */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Details</Text>

          {/* Address — tappable */}
          <Pressable style={styles.metaRow} onPress={() => openMaps(session.latitude, session.longitude, session.location)}>
            <View style={styles.metaIconWrap}>
              <Ionicons name="location" size={18} color={colors.accent} />
            </View>
            <View style={styles.metaContent}>
              <Text style={styles.metaLabel}>Location</Text>
              <Text style={styles.metaValueLink}>{session.location}</Text>
            </View>
            <Ionicons name="open-outline" size={16} color={colors.accent} />
          </Pressable>

          <View style={styles.divider} />

          {/* Time */}
          <View style={styles.metaRow}>
            <View style={styles.metaIconWrap}>
              <Ionicons name="time" size={18} color={colors.accent} />
            </View>
            <View style={styles.metaContent}>
              <Text style={styles.metaLabel}>Start Time</Text>
              <Text style={styles.metaValue}>{formatTime(session.startTime)}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Spots */}
          <View style={styles.metaRow}>
            <View style={styles.metaIconWrap}>
              <Ionicons name="people" size={18} color={colors.accent} />
            </View>
            <View style={styles.metaContent}>
              <Text style={styles.metaLabel}>Players</Text>
              <Text style={styles.metaValue}>{session.spotsFilled} / {session.spotsAvailable} spots filled</Text>
            </View>
          </View>

          {session.price > 0 && (
            <>
              <View style={styles.divider} />
              <View style={styles.metaRow}>
                <View style={styles.metaIconWrap}>
                  <Ionicons name="cash" size={18} color={colors.accent} />
                </View>
                <View style={styles.metaContent}>
                  <Text style={styles.metaLabel}>Entry Fee</Text>
                  <Text style={styles.metaValue}>${session.price.toFixed(2)}</Text>
                </View>
              </View>
            </>
          )}
        </View>

        {/* Host */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Host</Text>
          <View style={styles.hostRow}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{session.host.userName[0].toUpperCase()}</Text>
            </View>
            <Text style={styles.hostName}>{session.host.userName}</Text>
            {role === 'host' && <View style={styles.youBadge}><Text style={styles.youBadgeText}>You</Text></View>}
          </View>
        </View>

        {/* Participants */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Participants</Text>
          {session.participants.length === 0 ? (
            <Text style={styles.emptyParticipants}>No one has joined yet.</Text>
          ) : (
            session.participants.map((p) => {
              const isHost = p.profile.id === session.host.id;
              return (
                <View key={p.profile.id} style={styles.participantRow}>
                  <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>{p.profile.userName[0].toUpperCase()}</Text>
                  </View>
                  <Text style={styles.participantName}>{p.profile.userName}</Text>
                  {isHost && (
                    <View style={styles.hostTag}><Text style={styles.hostTagText}>host</Text></View>
                  )}
                  {role === 'host' && !isHost && (
                    <View style={styles.participantActions}>
                      <Pressable
                        style={styles.makeHostBtn}
                        onPress={() => handleTransferHost(p.profile.id, p.profile.userName)}>
                        <Ionicons name="swap-horizontal-outline" size={16} color={colors.amber} />
                      </Pressable>
                      <Pressable
                        style={styles.kickBtn}
                        onPress={() => handleKick(p.id, p.profile.userName)}>
                        <Ionicons name="remove-circle-outline" size={18} color={colors.red} />
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>
        {/* Winner picker — host, game closed, no result logged yet */}
        {isClosed && role === 'host' && !session.gameResult && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Pick the Winner</Text>
            <Text style={styles.resultSub}>Select the player who won this game.</Text>
            {session.participants.map(p => {
              const selected = selectedWinnerId === p.profile.id;
              return (
                <Pressable
                  key={p.profile.id}
                  style={[styles.winnerRow, selected && styles.winnerRowSelected]}
                  onPress={() => setSelectedWinnerId(p.profile.id)}>
                  <View style={[styles.avatarCircle, selected && styles.avatarCircleSelected]}>
                    <Text style={[styles.avatarText, selected && styles.avatarTextSelected]}>
                      {p.profile.userName[0].toUpperCase()}
                    </Text>
                  </View>
                  <Text style={[styles.participantName, selected && styles.winnerNameSelected]}>
                    {p.profile.userName}
                  </Text>
                  {selected && <Ionicons name="trophy" size={18} color={colors.amber} />}
                </Pressable>
              );
            })}
            <Pressable
              style={[styles.submitResultBtn, (!selectedWinnerId || submitting) && styles.submitResultBtnDisabled]}
              onPress={handleLogResult}
              disabled={!selectedWinnerId || submitting}>
              <Text style={styles.submitResultBtnText}>
                {submitting ? 'Submitting…' : 'Submit Result'}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Waiting for host to log — player, game closed, no result yet */}
        {isClosed && role === 'player' && !session.gameResult && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Game Over</Text>
            <View style={styles.waitingRow}>
              <Ionicons name="hourglass-outline" size={20} color={colors.muted} />
              <Text style={styles.resultSub}>Waiting for the host to log the winner…</Text>
            </View>
          </View>
        )}

        {/* Confirm / dispute — result logged, player hasn't responded */}
        {isClosed && session.gameResult && !session.myRecord?.confirmed && !session.myRecord?.disputed && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Confirm Result</Text>
            <View style={styles.winnerAnnouncement}>
              <Ionicons name="trophy" size={28} color={colors.amber} />
              <Text style={styles.winnerAnnouncementText}>{session.gameResult.winnerName} won!</Text>
            </View>
            {session.myRecord && (
              <View style={[styles.myResultBadge, session.myRecord.result === 'WIN' ? styles.myResultWin : styles.myResultLoss]}>
                <Text style={styles.myResultText}>
                  Your result: {session.myRecord.result}
                </Text>
              </View>
            )}
            <Text style={styles.confirmCount}>
              {session.gameResult.confirmed} of {session.gameResult.total} players confirmed
            </Text>
            <View style={styles.confirmRow}>
              <Pressable style={styles.confirmBtn} onPress={() => handleConfirm(true)}>
                <Ionicons name="checkmark-circle-outline" size={18} color={colors.white} />
                <Text style={styles.confirmBtnText}>Confirm</Text>
              </Pressable>
              <Pressable style={styles.disputeBtn} onPress={() => handleConfirm(false)}>
                <Ionicons name="close-circle-outline" size={18} color={colors.red} />
                <Text style={styles.disputeBtnText}>Dispute</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Already responded */}
        {isClosed && session.gameResult && (session.myRecord?.confirmed || session.myRecord?.disputed) && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Result</Text>
            <View style={styles.winnerAnnouncement}>
              <Ionicons name="trophy" size={28} color={colors.amber} />
              <Text style={styles.winnerAnnouncementText}>{session.gameResult.winnerName} won!</Text>
            </View>
            <Text style={styles.confirmCount}>
              {session.gameResult.confirmed} of {session.gameResult.total} players confirmed
            </Text>
            <View style={[styles.respondedBadge, session.myRecord?.disputed && styles.respondedDisputed]}>
              <Text style={styles.respondedBadgeText}>
                {session.myRecord?.disputed ? 'You disputed this result' : 'You confirmed this result'}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom action — players only, not in a closed session */}
      {role === 'player' && !isClosed && (
        <View style={styles.bottomBar}>
          <Pressable style={styles.leaveBtn} onPress={handleLeave}>
            <Ionicons name="exit-outline" size={18} color={colors.white} />
            <Text style={styles.leaveBtnText}>Leave Game</Text>
          </Pressable>
        </View>
      )}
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
  scrollContent: {
    paddingBottom: spacing.huge,
  },

  /* Hero */
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  heroEmoji: {
    fontSize: 40,
    marginRight: spacing.md,
  },
  heroText: {
    flex: 1,
  },
  gameTitle: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.xxl,
    color: colors.accentDark,
  },
  gameType: {
    fontSize: fontSizes.md,
    color: colors.muted,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  statusOpen: {
    backgroundColor: colors.accentLight,
  },
  statusInProgress: {
    backgroundColor: colors.amberLight,
  },
  statusText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statusTextOpen: {
    color: colors.accent,
  },
  statusTextInProgress: {
    color: colors.amber,
  },

  /* Sections */
  section: {
    marginTop: spacing.lg,
    marginHorizontal: spacing.lg,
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

  /* Meta rows */
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  metaIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaContent: {
    flex: 1,
  },
  metaLabel: {
    fontSize: fontSizes.xs,
    color: colors.muted,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metaValue: {
    fontSize: fontSizes.md,
    color: colors.text,
    fontWeight: '500',
    marginTop: 2,
  },
  metaValueLink: {
    fontSize: fontSizes.md,
    color: colors.accent,
    fontWeight: '500',
    marginTop: 2,
    textDecorationLine: 'underline',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },

  /* Host */
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarCircle: {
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
  hostName: {
    flex: 1,
    fontSize: fontSizes.md,
    fontWeight: '600',
    color: colors.text,
  },
  youBadge: {
    backgroundColor: colors.accentLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  youBadgeText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
  },

  /* Participants */
  participantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  participantName: {
    flex: 1,
    fontSize: fontSizes.md,
    color: colors.text,
    fontWeight: '500',
  },
  hostTag: {
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  hostTagText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.white,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyParticipants: {
    fontSize: fontSizes.md,
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  participantActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  makeHostBtn: {
    padding: spacing.xs,
  },
  kickBtn: {
    padding: spacing.xs,
  },

  /* Result / winner picker */
  resultSub: {
    fontSize: fontSizes.md,
    color: colors.muted,
    marginBottom: spacing.md,
  },
  winnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface2,
  },
  winnerRowSelected: {
    borderColor: colors.amber,
    backgroundColor: '#fef3c7',
  },
  avatarCircleSelected: {
    backgroundColor: colors.amber,
  },
  avatarTextSelected: {
    color: colors.white,
  },
  winnerNameSelected: {
    fontWeight: '700',
    color: colors.accentDark,
  },
  submitResultBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.accent,
    borderRadius: radii.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
  },
  submitResultBtnDisabled: {
    opacity: 0.35,
  },
  submitResultBtnText: {
    color: colors.white,
    fontSize: fontSizes.lg,
    fontWeight: '700',
  },
  waitingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  winnerAnnouncement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  winnerAnnouncementText: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.xxl,
    color: colors.accentDark,
  },
  myResultBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    marginBottom: spacing.md,
  },
  myResultWin: {
    backgroundColor: colors.accentLight,
  },
  myResultLoss: {
    backgroundColor: '#fee2e2',
  },
  myResultText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.accentDark,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  confirmCount: {
    fontSize: fontSizes.md,
    color: colors.muted,
    marginBottom: spacing.md,
  },
  confirmRow: {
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
  respondedBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.accentLight,
  },
  respondedDisputed: {
    backgroundColor: '#fee2e2',
  },
  respondedBadgeText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.accentDark,
  },

  /* Bottom bar */
  bottomBar: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  leaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.red,
    borderRadius: radii.lg,
    paddingVertical: spacing.md + 3,
  },
  leaveBtnText: {
    color: colors.white,
    fontSize: fontSizes.lg,
    fontWeight: '700',
  },
});
