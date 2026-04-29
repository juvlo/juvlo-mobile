import React, {useEffect, useState} from 'react';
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
import {colors, fonts, fontSizes, spacing, radii} from '../src/theme';

async function parseApiResponse(res: Response) {
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch {}
  return {json, text};
}

export default function LogResultScreen() {
  const {activeSession} = useActiveSession();
  const {token} = useAuth();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const [selectedWinnerId, setSelectedWinnerId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Guard: only the host belongs here.
  // Do NOT redirect when gameResult appears — the socket handler in ActiveSessionContext
  // already navigates to /result-status on session-winner-logged. A second redirect here
  // would cause a double-push glitch.
  useEffect(() => {
    if (!activeSession) { router.replace('/'); return; }
    if (activeSession.role !== 'host') { router.replace('/game-detail'); return; }
  }, [activeSession]);

  if (!activeSession || activeSession.role !== 'host') return null;

  // Refresh hasn't caught up yet — show a spinner instead of redirecting
  if (activeSession.session.status !== 'CLOSED') {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ActivityIndicator style={styles.loader} color={colors.accent} size="large" />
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

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={colors.accentDark} />
        </Pressable>
        <Text style={styles.headerTitle}>Log Result</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.heroEmoji}>🏆</Text>
          <Text style={styles.heroTitle}>{session.title}</Text>
          <Text style={styles.heroSub}>Who won this game?</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Select the Winner</Text>
          {participants.length === 0 ? (
            <Text style={styles.emptyText}>No participants found.</Text>
          ) : (
            participants.map(p => {
              const selected = selectedWinnerId === p.profile.id;
              return (
                <Pressable
                  key={p.profile.id}
                  style={[styles.playerRow, selected && styles.playerRowSelected]}
                  onPress={() => setSelectedWinnerId(p.profile.id)}>
                  <View style={[styles.avatar, selected && styles.avatarSelected]}>
                    <Text style={[styles.avatarText, selected && styles.avatarTextSelected]}>
                      {p.profile.userName[0].toUpperCase()}
                    </Text>
                  </View>
                  <Text style={[styles.playerName, selected && styles.playerNameSelected]}>
                    {p.profile.userName}
                  </Text>
                  {selected && (
                    <Ionicons name="trophy" size={20} color={colors.amber} />
                  )}
                  {!selected && (
                    <View style={styles.unselectedCircle} />
                  )}
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          style={[styles.submitBtn, (!selectedWinnerId || submitting) && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={!selectedWinnerId || submitting}>
          <Ionicons name="trophy-outline" size={18} color={colors.white} />
          <Text style={styles.submitBtnText}>
            {submitting ? 'Submitting…' : 'Submit Result'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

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
  scroll: {
    paddingBottom: spacing.huge,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: spacing.xl + spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  heroEmoji: {
    fontSize: 56,
    marginBottom: spacing.md,
  },
  heroTitle: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.xxl,
    color: colors.accentDark,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  heroSub: {
    fontSize: fontSizes.md,
    color: colors.muted,
  },
  section: {
    margin: spacing.lg,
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
  emptyText: {
    fontSize: fontSizes.md,
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface2,
  },
  playerRowSelected: {
    borderColor: colors.amber,
    backgroundColor: '#fef9ec',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSelected: {
    backgroundColor: colors.amber,
  },
  avatarText: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.accent,
  },
  avatarTextSelected: {
    color: colors.white,
  },
  playerName: {
    flex: 1,
    fontSize: fontSizes.md,
    fontWeight: '500',
    color: colors.text,
  },
  playerNameSelected: {
    fontWeight: '700',
    color: colors.accentDark,
  },
  unselectedCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.accent,
    borderRadius: radii.lg,
    paddingVertical: spacing.md + 3,
  },
  submitBtnDisabled: {
    opacity: 0.35,
  },
  submitBtnText: {
    color: colors.white,
    fontSize: fontSizes.lg,
    fontWeight: '700',
  },
});
