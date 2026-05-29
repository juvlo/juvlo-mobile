import React, {useMemo} from 'react';
import {Text, View, Pressable} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useColors} from '../../theme';
import {makeStyles} from '../../screens/styles/HostScreenStyles';

interface EmptyStateProps {
  onHostGame: () => void;
}

export default function EmptyState({onHostGame}: EmptyStateProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  return (
    <View style={styles.emptyWrap}>
      <Pressable
        style={({pressed}) => [styles.hostCTA, pressed && styles.hostCTAPressed]}
        onPress={onHostGame}>
        <View style={styles.hostCTAIconWrap}>
          <Ionicons name="add" size={24} color={c.accent} />
        </View>
        <Text style={styles.hostCTATitle}>Host a Game Night</Text>
        <Text style={styles.hostCTASub}>Set max players & entry fees</Text>
      </Pressable>
    </View>
  );
}
