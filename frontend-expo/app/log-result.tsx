import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useActiveSession} from '../src/context/ActiveSessionContext';
import {useAuth} from '../src/context/AuthContext';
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
    loader: {
      flex: 1,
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
      paddingHorizontal: 24,
      paddingTop: 24,
      paddingBottom: spacing.huge,
    },
    titleText: {
      fontSize: fontSizes.xxl,
      fontWeight: '700',
      color: c.text,
      fontFamily: fonts.sans,
      marginBottom: 8,
    },
    subtitleText: {
      fontSize: fontSizes.sm,
      color: c.muted,
      fontFamily: fonts.sans,
      marginBottom: 32,
      lineHeight: 18,
    },
    playerRow: {
      width: '100%',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: c.border,
      backgroundColor: c.surface,
      marginBottom: 12,
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.04,
      shadowRadius: 4,
      elevation: 1,
    },
    playerRowSelected: {
      borderColor: c.accent,
      backgroundColor: c.accentLight,
    },
    playerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      flex: 1,
    },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarSelected: {
      backgroundColor: c.accent,
    },
    avatarText: {
      fontWeight: '700',
      fontSize: fontSizes.xl,
      color: c.accent,
      fontFamily: fonts.sans,
    },
    avatarTextSelected: {
      color: '#ffffff',
    },
    playerName: {
      fontWeight: '700',
      fontSize: fontSizes.xl,
      color: c.text,
      fontFamily: fonts.sans,
    },
    radioCircle: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: c.border,
      backgroundColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioCircleSelected: {
      backgroundColor: c.accent,
      borderColor: c.accent,
    },
    footer: {
      backgroundColor: c.surface,
      borderTopWidth: 1,
      borderTopColor: c.border,
      paddingHorizontal: 20,
      paddingVertical: 20,
    },
    submitBtn: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      backgroundColor: c.text,
      borderRadius: 18,
      paddingVertical: 16,
      shadowColor: c.black,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 5,
    },
    submitBtnDisabled: {
      backgroundColor: c.surface2,
      shadowOpacity: 0,
      elevation: 0,
    },
    submitBtnText: {
      color: c.bg,
      fontSize: fontSizes.xl,
      fontWeight: '700',
      fontFamily: fonts.sans,
    },
    submitBtnTextDisabled: {
      color: c.muted,
    },
  });
}

export default function LogResultScreen() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const {activeSession} = useActiveSession();
  const {token} = useAuth();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const [selectedWinnerId, setSelectedWinnerId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Guard: only the host belongs here.
  // Do NOT redirect when activeSession is null — the session ending is handled by socket
  // events in ActiveSessionContext (onResultFinalized owns navigation to /game-over).
  // Redirecting here would race game-over's router.replace and produce a blank screen.
  // Do NOT redirect when gameResult appears — session-winner-logged already pushes /result-status.
  useEffect(() => {
    if (!activeSession) return;
    if (activeSession.role !== 'host') { router.replace('/game-detail'); return; }
  }, [activeSession]);

  if (!activeSession || activeSession.role !== 'host') return null;

  // Refresh hasn't caught up yet — show a spinner instead of redirecting
  if (activeSession.session.status !== 'CLOSED') {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ActivityIndicator style={styles.loader} color={c.accent} size="large" />
      </SafeAreaView>
    );
  }

  const {session} = activeSession;
  const participants = session.participants;

  const handleSubmit = async () => {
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
      }
      // Navigation to /result-status is driven by the session-winner-logged socket event
      // in ActiveSessionContext — no need to navigate here.
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const hasWinner = selectedWinnerId !== null;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={20} color={c.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Log Result</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.screenBody}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.titleText}>Who won the game?</Text>
        <Text style={styles.subtitleText}>
          Select the primary winner. All players must confirm this result for stats to update.
        </Text>

        {participants.length === 0 ? (
          <Text style={{color: c.muted, textAlign: 'center', paddingVertical: spacing.lg, fontFamily: fonts.sans}}>
            No participants found.
          </Text>
        ) : (
          participants.map(p => {
            const selected = selectedWinnerId === p.profile.id;
            return (
              <Pressable
                key={p.profile.id}
                style={[styles.playerRow, selected && styles.playerRowSelected]}
                onPress={() => setSelectedWinnerId(p.profile.id)}>
                <View style={styles.playerLeft}>
                  <View style={[styles.avatar, selected && styles.avatarSelected]}>
                    <Text style={[styles.avatarText, selected && styles.avatarTextSelected]}>
                      {p.profile.userName[0].toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.playerName}>{p.profile.userName}</Text>
                </View>
                <View style={[styles.radioCircle, selected && styles.radioCircleSelected]}>
                  {selected && (
                    <Ionicons name="checkmark" size={14} color="#ffffff" />
                  )}
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          style={[styles.submitBtn, (!hasWinner || submitting) && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={!hasWinner || submitting}>
          <Text style={[styles.submitBtnText, (!hasWinner || submitting) && styles.submitBtnTextDisabled]}>
            {submitting ? 'Submitting…' : 'Submit for Confirmation'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
