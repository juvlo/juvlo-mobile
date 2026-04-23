import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {ActiveSessionData} from '../../context/ActiveSessionContext';
import {useConfirmTimer, formatCountdown} from '../../hooks/useConfirmTimer';
import {colors, fonts, fontSizes, spacing, radii} from '../../theme';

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

function getStatusColors(label: string): {bg: string; text: string} {
  if (label === 'In Progress') return {bg: colors.amberLight, text: colors.amber};
  if (label === 'Awaiting Votes' || label === 'Confirm Result') return {bg: '#fef2f2', text: colors.red};
  if (label === 'Logging Result' || label === 'Game Ended') return {bg: colors.surface2, text: colors.muted};
  return {bg: colors.accentLight, text: colors.accent};
}

interface Props {
  activeSession: NonNullable<ActiveSessionData>;
  onPress: () => void;
}

export default function HomeActiveCard({activeSession, onPress}: Props) {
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
  const statusColors = getStatusColors(statusLabel);
  const emoji = getEmoji(session.type);

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <Text style={styles.currentGameLabel}>🎮 Current Game</Text>
      <View style={styles.row}>
        {/* Emoji */}
        <Text style={styles.emoji}>{emoji}</Text>

        {/* Title + meta */}
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{session.title}</Text>
          <Text style={styles.meta}>
            {role === 'host' ? 'Hosting' : 'Playing'} · {participants.length} player{participants.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {/* Status badge */}
        <View style={[styles.badge, {backgroundColor: statusColors.bg}]}>
          <Text style={[styles.badgeText, {color: statusColors.text}]}>{statusLabel}</Text>
        </View>

        <Ionicons name="chevron-forward" size={16} color={colors.muted} />
      </View>

      {/* Timer row — only for players who need to vote */}
      {showTimer && (
        <View style={[styles.timerRow, isUrgent && styles.timerRowUrgent]}>
          <Ionicons name="timer-outline" size={13} color={isUrgent ? colors.red : colors.muted} />
          <Text style={[styles.timerText, isUrgent && styles.timerTextUrgent]}>
            {secondsLeft > 0
              ? `Auto-confirmed in ${formatCountdown(secondsLeft)} if you don't vote`
              : 'Your vote has been auto-confirmed'}
          </Text>
        </View>
      )}

      {/* Awaiting votes summary — for host */}
      {role === 'host' && session.status === 'CLOSED' && gameResult && (
        <View style={styles.timerRow}>
          <Ionicons name="people-outline" size={13} color={colors.muted} />
          <Text style={styles.timerText}>
            {gameResult.confirmed} of {gameResult.total} players confirmed
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.xl,
    marginBottom: spacing.md,
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.accent,
    padding: 13,
    gap: spacing.sm,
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
    color: colors.text,
    fontFamily: fonts.sans,
  },
  meta: {
    fontSize: fontSizes.xs,
    color: colors.muted,
    marginTop: 1,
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
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingTop: 2,
  },
  timerRowUrgent: {},
  timerText: {
    fontSize: fontSizes.xs,
    color: colors.muted,
    flex: 1,
  },
  timerTextUrgent: {
    color: colors.red,
    fontWeight: '600',
  },
  currentGameLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
});
