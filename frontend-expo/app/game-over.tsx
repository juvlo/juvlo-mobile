import React, {useEffect, useRef} from 'react';
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router, useLocalSearchParams} from 'expo-router';
import {useActiveSession} from '../src/context/ActiveSessionContext';
import {colors, fonts, fontSizes, spacing, radii} from '../src/theme';

const REDIRECT_DELAY_MS = 4500;

export default function GameOverScreen() {
  const {result} = useLocalSearchParams<{result: 'WIN' | 'LOSS'}>();
  const {refresh} = useActiveSession();

  const isWin = result === 'WIN';

  // Animations
  const emojiScale = useRef(new Animated.Value(0)).current;
  const emojiOpacity = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslate = useRef(new Animated.Value(20)).current;
  const subOpacity = useRef(new Animated.Value(0)).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Staggered entrance animation
    Animated.sequence([
      // 1. Emoji bounces in
      Animated.parallel([
        Animated.spring(emojiScale, {
          toValue: 1,
          tension: 80,
          friction: 6,
          useNativeDriver: true,
        }),
        Animated.timing(emojiOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]),
      // 2. Title slides up and fades in
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(titleTranslate, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
      ]),
      // 3. Subtitle + button fade in
      Animated.parallel([
        Animated.timing(subOpacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(btnOpacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Auto-redirect after delay
    const timer = setTimeout(() => {
      goHome();
    }, REDIRECT_DELAY_MS);

    return () => clearTimeout(timer);
  }, []);

  const goHome = () => {
    refresh(); // clears activeSession since result is now finalized
    router.replace('/(tabs)/');
  };

  return (
    <SafeAreaView
      style={[styles.container, isWin ? styles.containerWin : styles.containerLoss]}
      edges={['top', 'bottom']}>
      <View style={styles.body}>
        {/* Animated emoji */}
        <Animated.Text
          style={[
            styles.emoji,
            {
              opacity: emojiOpacity,
              transform: [{scale: emojiScale}],
            },
          ]}>
          {isWin ? '🏆' : '😔'}
        </Animated.Text>

        {/* Animated title */}
        <Animated.Text
          style={[
            styles.title,
            isWin ? styles.titleWin : styles.titleLoss,
            {
              opacity: titleOpacity,
              transform: [{translateY: titleTranslate}],
            },
          ]}>
          {isWin ? 'You Won!' : 'Better Luck\nNext Time'}
        </Animated.Text>

        {/* Subtitle */}
        <Animated.Text style={[styles.sub, {opacity: subOpacity}]}>
          {isWin
            ? 'Your stats have been updated. Keep the streak going!'
            : 'Your stats have been updated. The next win is closer than you think.'}
        </Animated.Text>

        {/* Decorative dots for WIN */}
        {isWin && (
          <Animated.View style={[styles.sparkleRow, {opacity: subOpacity}]}>
            {['✨', '⭐', '✨'].map((s, i) => (
              <Text key={i} style={styles.sparkle}>{s}</Text>
            ))}
          </Animated.View>
        )}
      </View>

      {/* Home button */}
      <Animated.View style={[styles.footer, {opacity: btnOpacity}]}>
        <Text style={styles.redirectHint}>Returning to home automatically…</Text>
        <Pressable
          style={[styles.homeBtn, isWin ? styles.homeBtnWin : styles.homeBtnLoss]}
          onPress={goHome}>
          <Text style={styles.homeBtnText}>Back to Home</Text>
        </Pressable>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  containerWin: {
    backgroundColor: '#f0fdf4',
  },
  containerLoss: {
    backgroundColor: colors.bg,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  emoji: {
    fontSize: 96,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 42,
    textAlign: 'center',
    lineHeight: 50,
  },
  titleWin: {
    color: '#15803d',
  },
  titleLoss: {
    color: colors.accentDark,
  },
  sub: {
    fontSize: fontSizes.md,
    color: colors.text2,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 280,
  },
  sparkleRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.sm,
  },
  sparkle: {
    fontSize: 28,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    gap: spacing.sm,
    alignItems: 'center',
  },
  redirectHint: {
    fontSize: fontSizes.sm,
    color: colors.muted,
  },
  homeBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
    paddingVertical: spacing.md + 3,
  },
  homeBtnWin: {
    backgroundColor: '#16a34a',
  },
  homeBtnLoss: {
    backgroundColor: colors.accent,
  },
  homeBtnText: {
    color: colors.white,
    fontSize: fontSizes.lg,
    fontWeight: '700',
  },
});
