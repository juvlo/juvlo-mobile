import React, {useMemo} from 'react';
import {Pressable, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useColors} from '../../theme';
import {makeStyles} from '../../screens/styles/HostScreenStyles';
import {ActiveSessionData} from '../../context/ActiveSessionContext';

interface ActiveSessionCardProps {
  activeSession: ActiveSessionData;
  onPress?: () => void;
}

export default function ActiveSessionCard({
  activeSession,
  onPress,
}: ActiveSessionCardProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  if (!activeSession) return null;
  const {role, session} = activeSession;
  const isOpen = session.status === 'OPEN';
  const isInProgress = session.status === 'INPROGRESS';
  const isClosed = session.status === 'CLOSED';

  const statusLabel = isInProgress ? 'IN PROGRESS' : isClosed ? 'GAME OVER' : 'OPEN';
  const badgeStyle = isInProgress ? styles.statusBadge : isClosed ? styles.statusBadgeRed : styles.statusBadgeAmber;
  const dotStyle = isInProgress ? styles.pulseDot : isClosed ? styles.pulseDotRed : styles.pulseDotAmber;
  const textStyle = isInProgress ? styles.statusText : isClosed ? styles.statusTextRed : styles.statusTextAmber;

  // Build participant initials for the avatar stack
  const participants = session.participants.slice(0, 4);

  const footerHint = isInProgress
    ? (role === 'host' ? 'Tap to manage' : 'Tap to view game')
    : isClosed
      ? 'Tap to see results'
      : 'Wait for your turn...';

  return (
    <View style={styles.activeSection}>
      <Pressable
        style={({pressed}) => [styles.activeCard, pressed && styles.activeCardPressed]}
        onPress={onPress}>

        {/* Orange left accent bar */}
        <View style={styles.leftBar} />

        <View style={styles.activeCardInner}>
          {/* Header row: status + play icon */}
          <View style={styles.activeCardHeaderRow}>
            <View style={styles.activeCardLeft}>
              {/* Status badge */}
              <View style={badgeStyle}>
                <View style={dotStyle} />
                <Text style={textStyle}>{statusLabel}</Text>
              </View>
              <Text style={styles.activeCardTitle} numberOfLines={1}>
                {session.title}
              </Text>
              <Text style={styles.activeCardLocation} numberOfLines={1}>
                {session.location}
              </Text>
            </View>
            <View style={styles.playIconWrap}>
              <Ionicons
                name="play"
                size={20}
                color={c.accent}
              />
            </View>
          </View>

          {/* Footer: participant avatars + hint */}
          <View style={styles.activeCardFooter}>
            <View style={styles.avatarStack}>
              {participants.map((p, i) => (
                <View
                  key={p.profile.id}
                  style={[styles.stackAvatar, {marginLeft: i > 0 ? -10 : 0}]}>
                  <Text style={styles.stackAvatarText}>
                    {p.profile.userName[0]?.toUpperCase() ?? '?'}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={[styles.footerHint, isOpen && styles.footerHintMuted]}>
              {footerHint}
            </Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
}
