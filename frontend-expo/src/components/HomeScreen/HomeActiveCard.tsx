import React, {useMemo} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {ActiveSessionData} from '../../context/ActiveSessionContext';
import {useConfirmTimer, formatCountdown} from '../../hooks/useConfirmTimer';
import {useColors, fonts, fontSizes, spacing, radii} from '../../theme';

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

function getStatusLabel(activeSession: NonNullable<ActiveSessionData>): string {
  const {role, session} = activeSession;
  if (session.status === 'OPEN') return 'Open';
  if (session.status === 'INPROGRESS') return 'In Progress';
  if (session.status === 'CLOSED') {
    if (role === 'host') return session.gameResult ? 'Awaiting Votes' : 'Logging Result';
    return session.gameResult ? 'Confirm Result' : 'Game Ended';
  }
  return session.status;
}

function makeStyles(c: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    card: {
      marginHorizontal: spacing.xl,
      marginBottom: spacing.md,
      marginTop: spacing.md,
      backgroundColor: c.surface,
      borderRadius: radii.xl,
      borderWidth: 1.5,
      borderColor: c.accent,
      padding: 13,
      gap: spacing.sm,
      shadowColor: c.accent,
      shadowOffset: {width: 0, height: 2},
      shadowOpacity: 0.12,
      shadowRadius: 6,
      elevation: 3,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    emoji: {
      fontSize: 22,
      minWidth: 28,
      textAlign: 'center',
    },
    info: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      fontSize: fontSizes.md,
      fontWeight: '700',
      color: c.text,
      fontFamily: fonts.sans,
    },
    meta: {
      fontSize: fontSizes.xs,
      color: c.muted,
      marginTop: 1,
      fontFamily: fonts.sans,
    },
    badge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
      borderRadius: radii.pill,
      flexShrink: 0,
    },
    badgeText: {
      fontSize: 10,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.4,
      fontFamily: fonts.sans,
    },
    timerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingTop: 2,
    },
    timerText: {
      fontSize: fontSizes.xs,
      color: c.muted,
      flex: 1,
      fontFamily: fonts.sans,
    },
    currentGameLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: c.accent,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginBottom: 2,
      fontFamily: fonts.sans,
    },
  });
}

interface Props {
  activeSession: NonNullable<ActiveSessionData>;
  onPress: () => void;
}

export default function HomeActiveCard({activeSession, onPress}: Props) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const {role, session} = activeSession;
  const {gameResult, participants} = session;

  const showTimer =
    role === 'player' &&
    session.status === 'CLOSED' &&
    !!gameResult?.autoConfirmAt &&
    !activeSession.session.myRecord?.confirmed &&
    !activeSession.session.myRecord?.disputed;

  const secondsLeft = useConfirmTimer(showTimer ? gameResult!.autoConfirmAt : null);
  const isUrgent = secondsLeft <= 60 && secondsLeft > 0;

  const statusLabel = getStatusLabel(activeSession);
  const emoji = getEmoji(session.type);

  const statusColors = useMemo(() => {
    if (statusLabel === 'In Progress') return {bg: c.amberLight, text: c.amber};
    if (statusLabel === 'Awaiting Votes' || statusLabel === 'Confirm Result') return {bg: c.redLight, text: c.red};
    if (statusLabel === 'Logging Result' || statusLabel === 'Game Ended') return {bg: c.surface2, text: c.muted};
    return {bg: c.accentLight, text: c.accent};
  }, [statusLabel, c]);

  return (
    <Pressable
      style={({pressed}) => [styles.card, pressed && {opacity: 0.9}]}
      onPress={onPress}>
      <Text style={styles.currentGameLabel}>🎮 Current Game</Text>
      <View style={styles.row}>
        <Text style={styles.emoji}>{emoji}</Text>
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{session.title}</Text>
          <Text style={styles.meta}>
            {role === 'host' ? 'Hosting' : 'Playing'} · {participants.length} player{participants.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <View style={[styles.badge, {backgroundColor: statusColors.bg}]}>
          <Text style={[styles.badgeText, {color: statusColors.text}]}>{statusLabel}</Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={c.muted} />
      </View>

      {showTimer && (
        <View style={styles.timerRow}>
          <Ionicons name="timer-outline" size={13} color={isUrgent ? c.red : c.muted} />
          <Text style={[styles.timerText, isUrgent && {color: c.red, fontWeight: '600'}]}>
            {secondsLeft > 0
              ? `Auto-confirmed in ${formatCountdown(secondsLeft)} if you don't vote`
              : 'Your vote has been auto-confirmed'}
          </Text>
        </View>
      )}

      {role === 'host' && session.status === 'CLOSED' && gameResult && (
        <View style={styles.timerRow}>
          <Ionicons name="people-outline" size={13} color={c.muted} />
          <Text style={styles.timerText}>
            {gameResult.confirmed} of {gameResult.total} players confirmed
          </Text>
        </View>
      )}
    </Pressable>
  );
}
