import React from 'react';
import {Text, View, StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors, fonts, fontSizes, spacing} from '../theme';

export default function HostScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Host a Game</Text>
        <Text style={styles.sub}>Coming soon</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.bg},
  header: {paddingHorizontal: spacing.xl, paddingTop: spacing.xl},
  title: {fontFamily: fonts.serif, fontSize: fontSizes.title, color: colors.accentDark},
  sub: {color: colors.muted, fontSize: fontSizes.md, marginTop: 3},
});
