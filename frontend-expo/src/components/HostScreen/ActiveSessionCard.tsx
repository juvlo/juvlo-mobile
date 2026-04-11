import React from 'react';
import {Pressable, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {colors} from '../../theme';
import {styles} from '../../screens/styles/HostScreenStyles';

type ActiveSessionData = {
  role: 'host' | 'player';
  session: {
    id: number;
    title: string;
    type: string;
    location: string;
    status: 'OPEN' | 'INPROGRESS';
    spotsAvailable: number;
    spotsFilled: number;
    startTime: string;
    price: number;
    priceDest: 'TO_HOST' | 'TO_VENUE' | null;
    visibility: 'PUBLIC' | 'FRIENDS_ONLY' | 'INVITE_ONLY';
    host: {id: number; userName: string};
    participants: {profile: {id: number; userName: string}}[];
  };
} | null;

const GAME_EMOJI: Record<string, string> = {
  catan: '🏝️',
  poker: '🃏',
  chess: '♟️',
  mtg: '⚡',
  'd&d': '🐉',
  monopoly: '🎩',
  risk: '🌍',
};

function getEmoji(type: string) {
  const key = type.toLowerCase();
  for (const [k, v] of Object.entries(GAME_EMOJI)) {
    if (key.includes(k)) return v;
  }
  return '🎲';
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

interface ActiveSessionCardProps {
  activeSession: ActiveSessionData;
  onEdit?: () => void;
  onCancel?: () => void;
}

export default function ActiveSessionCard({activeSession, onEdit, onCancel}: ActiveSessionCardProps) {
  if (!activeSession) return null;
  const {role, session} = activeSession;
  const isInProgress = session.status === 'INPROGRESS';

  return (
    <View style={styles.activeSection}>
      <Text style={styles.activeSectionLabel}>
        {role === 'host' ? '🎯 Your Active Game' : '🎮 Currently Playing'}
      </Text>
      <View style={styles.activeCard}>
        <View style={styles.activeCardHeader}>
          <Text style={styles.activeEmoji}>{getEmoji(session.type)}</Text>
          <View style={styles.activeCardTitleWrap}>
            <Text style={styles.activeCardTitle}>{session.title}</Text>
            <Text style={styles.activeCardType}>{session.type}</Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              isInProgress ? styles.statusInProgress : styles.statusOpen,
            ]}>
            <Text
              style={[
                styles.statusText,
                isInProgress ? styles.statusTextInProgress : styles.statusTextOpen,
              ]}>
              {isInProgress ? 'In Progress' : 'Open'}
            </Text>
          </View>
        </View>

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

        <View style={styles.participantsRow}>
          <Text style={styles.roleTag}>{role}</Text>
          {session.participants.map((p) => (
            <View key={p.profile.id} style={styles.participantChip}>
              <Text style={styles.participantChipText}>{p.profile.userName}</Text>
            </View>
          ))}
        </View>

        {role === 'host' && (
          <View style={styles.actionsRow}>
            {!isInProgress && onEdit && (
              <Pressable style={styles.editBtn} onPress={onEdit}>
                <Ionicons name="pencil-outline" size={14} color={colors.accent} />
                <Text style={styles.editBtnText}>Edit</Text>
              </Pressable>
            )}
            {onCancel && (
              <Pressable style={styles.cancelSessionBtn} onPress={onCancel}>
                <Ionicons name="close-circle-outline" size={14} color={colors.red} />
                <Text style={styles.cancelSessionBtnText}>Cancel</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </View>
  );
}