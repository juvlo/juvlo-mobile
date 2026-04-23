import React from 'react';
import {Pressable, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {colors} from '../../theme';
import {styles} from '../../screens/styles/HostScreenStyles';
import {ActiveSessionData} from '../../context/ActiveSessionContext';
import {useConfirmTimer, formatCountdown} from '../../hooks/useConfirmTimer';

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
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

interface ActiveSessionCardProps {
  activeSession: ActiveSessionData;
  onPress?: () => void;
  onEdit?: () => void;
  onCancel?: () => void;
  onStartGame?: () => void;
  onEndGame?: () => void;
}

export default function ActiveSessionCard({
  activeSession,
  onPress,
  onEdit,
  onCancel,
  onStartGame,
  onEndGame,
}: ActiveSessionCardProps) {
  if (!activeSession) return null;
  const {role, session} = activeSession;
  const isOpen = session.status === 'OPEN';
  const isInProgress = session.status === 'INPROGRESS';
  const isClosed = session.status === 'CLOSED';

  const showPlayerTimer =
    role === 'player' &&
    isClosed &&
    !!session.gameResult?.autoConfirmAt &&
    !session.myRecord?.confirmed &&
    !session.myRecord?.disputed;

  const secondsLeft = useConfirmTimer(showPlayerTimer ? session.gameResult!.autoConfirmAt : null);
  const isUrgent = secondsLeft <= 60 && secondsLeft > 0;

  return (
    <View style={styles.activeSection}>
      <Text style={styles.activeSectionLabel}>
        {role === 'host' ? '🎯 Your Active Game' : '🎮 Currently Playing'}
      </Text>
      <Pressable style={styles.activeCard} onPress={onPress}>
        {/* Title row */}
        <View style={styles.activeCardHeader}>
          <Text style={styles.activeEmoji}>{getEmoji(session.type)}</Text>
          <View style={styles.activeCardTitleWrap}>
            <Text style={styles.activeCardTitle}>{session.title}</Text>
            <Text style={styles.activeCardType}>{session.type}</Text>
          </View>
          <View style={[styles.statusBadge, isInProgress ? styles.statusInProgress : isClosed ? styles.statusClosed : styles.statusOpen]}>
            <Text style={[styles.statusText, isInProgress ? styles.statusTextInProgress : isClosed ? styles.statusTextClosed : styles.statusTextOpen]}>
              {isInProgress ? 'In Progress' : isClosed ? 'Game Over' : 'Open'}
            </Text>
          </View>
        </View>

        {/* Detail chips */}
        <View style={styles.activeCardDetails}>
          <View style={styles.detailItem}>
            <Ionicons name="location-outline" size={14} color={colors.muted} />
            <Text style={styles.detailText}>{session.location}</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="time-outline" size={14} color={colors.muted} />
            <Text style={styles.detailText}>{formatTime(session.startTime)}</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="people-outline" size={14} color={colors.muted} />
            <Text style={styles.detailText}>
              {session.spotsFilled}/{session.spotsAvailable} players
            </Text>
          </View>
        </View>

        {/* Participants */}
        <View style={styles.participantsRow}>
          <Text style={styles.roleTag}>{role}</Text>
          {session.participants.map((p) => (
            <View key={p.profile.id} style={styles.participantChip}>
              <Text style={styles.participantChipText}>{p.profile.userName}</Text>
            </View>
          ))}
        </View>

        {/* Actions — host only */}
        {role === 'host' && (
          <>
            {isInProgress && onEndGame && (
              <View style={styles.actionsRow}>
                <Pressable style={styles.endGameBtn} onPress={onEndGame}>
                  <Ionicons name="flag-outline" size={14} color={colors.white} />
                  <Text style={styles.endGameBtnText}>End Game</Text>
                </Pressable>
              </View>
            )}
            {isClosed && (
              <View style={styles.actionsRow}>
                <View style={styles.closedHint}>
                  <Ionicons name="trophy-outline" size={13} color={colors.muted} />
                  <Text style={styles.closedHintText}>
                    {session.gameResult ? `${session.gameResult.confirmed}/${session.gameResult.total} confirmed` : 'Tap to log the winner'}
                  </Text>
                </View>
              </View>
            )}
            {isOpen && (
              <View style={styles.actionsRow}>
                {onStartGame && session.spotsFilled >= 2 ? (
                  <Pressable style={styles.startGameBtn} onPress={onStartGame}>
                    <Ionicons name="play-circle-outline" size={14} color={colors.white} />
                    <Text style={styles.startGameBtnText}>Start Game</Text>
                  </Pressable>
                ) : (
                  <View style={styles.startGameHint}>
                    <Ionicons name="people-outline" size={13} color={colors.muted} />
                    <Text style={styles.startGameHintText}>
                      Need {2 - session.spotsFilled} more player{2 - session.spotsFilled !== 1 ? 's' : ''} to start
                    </Text>
                  </View>
                )}
              </View>
            )}
            {!isClosed && (
              <View style={styles.actionsRow}>
                {isOpen && onEdit && (
                  <Pressable style={styles.editBtn} onPress={onEdit}>
                    <Ionicons name="pencil-outline" size={14} color={colors.accent} />
                    <Text style={styles.editBtnText}>Edit</Text>
                  </Pressable>
                )}
                {onCancel && (
                  <Pressable style={styles.cancelSessionBtn} onPress={onCancel}>
                    <Ionicons name="close-circle-outline" size={14} color={colors.red} />
                    <Text style={styles.cancelSessionBtnText}>Cancel Game</Text>
                  </Pressable>
                )}
              </View>
            )}
          </>
        )}

        {/* Player sections */}
        {role === 'player' && (
          <>
            {showPlayerTimer && (
              <View style={[styles.actionsRow, isUrgent && {backgroundColor: '#fef2f2', borderRadius: 8, padding: 6}]}>
                <Ionicons name="timer-outline" size={14} color={isUrgent ? colors.red : colors.muted} />
                <Text style={[styles.detailText, {color: isUrgent ? colors.red : colors.muted, fontWeight: isUrgent ? '600' : '400'}]}>
                  {secondsLeft > 0
                    ? `Auto-confirmed in ${formatCountdown(secondsLeft)}`
                    : 'Vote auto-confirmed'}
                </Text>
              </View>
            )}
            <View style={styles.actionsRow}>
              <Ionicons name="chevron-forward-outline" size={14} color={colors.muted} />
              <Text style={[styles.detailText, {color: colors.muted}]}>Tap to view details</Text>
            </View>
          </>
        )}
      </Pressable>
    </View>
  );
}
