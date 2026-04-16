import React from 'react';
import {Text, View, Pressable} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {colors} from '../../theme';
import {styles} from '../../screens/styles/HostScreenStyles';

interface EmptyStateProps {
  onHostGame: () => void;
}

export default function EmptyState({onHostGame}: EmptyStateProps) {
  return (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>Games</Text>
        <Text style={styles.subtitle}>Host or join a game night</Text>
      </View>
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyEmoji}>🎲</Text>
        <Text style={styles.emptyTitle}>You're not in a game</Text>
        <Text style={styles.emptySub}>
          Host a game and players nearby will find you, or discover open games on the home tab
        </Text>
        <Pressable style={styles.hostBtn} onPress={onHostGame}>
          <Ionicons name="add" size={18} color={colors.white} />
          <Text style={styles.hostBtnText}>Host a Game</Text>
        </Pressable>
      </View>
    </>
  );
}