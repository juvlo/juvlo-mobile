import React, {useMemo} from 'react';
import {Pressable, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useColors} from '../../theme';
import {makeStyles} from '../../screens/styles/HostScreenStyles';
import {ActiveSessionData} from '../../context/ActiveSessionContext';
import {useAuth} from '../../context/AuthContext';

interface ActiveSessionCardProps {
  activeSession: ActiveSessionData;
  onPress?: () => void;
}

function getInitial(name: string) {
  return name.trim()[0]?.toUpperCase() ?? '?';
}

function getStatusLabel(status: string) {
  if (status === 'INPROGRESS') return 'IN PROGRESS';
  return status;
}

export default function ActiveSessionCard({activeSession, onPress}: ActiveSessionCardProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const {profile} = useAuth();

  if (!activeSession) return null;

  const {session} = activeSession;
  const players = [
    {id: `host-${session.host.id}`, name: session.host.userName, isCurrentUser: session.host.id === profile?.id},
    ...session.participants.map(player => ({
      id: `player-${player.id}`,
      name: player.profile.userName,
      isCurrentUser: player.profile.id === profile?.id,
    })),
  ].slice(0, 3);

  return (
    <View style={styles.activeSection}>
      <Pressable
        style={({pressed}) => [styles.activeCard, pressed && styles.activeCardPressed]}
        onPress={onPress}>
        <View style={styles.activeCardRail} />

        <View style={styles.activeGameHeader}>
          <View style={styles.activeGameCopy}>
            <View style={styles.activeStatusBadge}>
              <View style={styles.activeStatusDot} />
              <Text style={styles.activeStatusText}>{getStatusLabel(session.status)}</Text>
            </View>

            <Text style={styles.activeGameTitle} numberOfLines={1}>
              {session.title}
            </Text>
            <Text style={styles.activeGameLocation} numberOfLines={1}>
              {session.location}
            </Text>
          </View>

          <View style={styles.activePlayIconBox}>
            <Ionicons name="play" size={20} color={c.accent} />
          </View>
        </View>

        <View style={styles.activeGameFooter}>
          <View style={styles.activeAvatarStack}>
            {players.map((player, index) => (
              <View
                key={player.id}
                style={[
                  styles.activeAvatar,
                  index > 0 && styles.activeAvatarOverlap,
                  player.isCurrentUser && styles.activeAvatarCurrent,
                ]}>
                <Text style={styles.activeAvatarText}>{getInitial(player.name)}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.activeTurnText} numberOfLines={1}>
            Wait for your turn...
          </Text>
        </View>
      </Pressable>
    </View>
  );
}
