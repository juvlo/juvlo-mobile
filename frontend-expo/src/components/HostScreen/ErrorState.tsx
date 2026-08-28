import React, {useMemo} from 'react';
import {Text, View, Pressable} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useColors} from '../../theme';
import {makeStyles} from '../../screens/styles/HostScreenStyles';

interface ErrorStateProps {
  error: string;
  onRetry: () => void;
}

export default function ErrorState({error, onRetry}: ErrorStateProps) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Host</Text>
      </View>
      <View style={styles.centerWrap}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.retryBtn} onPress={onRetry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
