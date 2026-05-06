import React, {useEffect, useRef} from 'react';
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router, useLocalSearchParams} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useActiveSession} from '../src/context/ActiveSessionContext';
import {fonts, fontSizes, spacing} from '../src/theme';

// Always renders on a deep dark background regardless of light/dark mode —
// this is a "cinematic" end-of-game moment.
const DARK_BG = '#020617';
const REDIRECT_DELAY_MS = 5000;

export default function GameOverScreen() {
  const {result} = useLocalSearchParams<{result: 'WIN' | 'LOSS'}>();
  const {refresh} = useActiveSession();
  const isWin = result === 'WIN';

  // Animation values
  const glowOpacity  = useRef(new Animated.Value(0)).current;
  const iconScale    = useRef(new Animated.Value(0.4)).current;
  const iconOpacity  = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleY       = useRef(new Animated.Value(24)).current;
  const subOpacity   = useRef(new Animated.Value(0)).current;
  const btnOpacity   = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      // Glow fades in
      Animated.timing(glowOpacity, {toValue: 1, duration: 600, useNativeDriver: true}),
      // Icon pops in
      Animated.parallel([
        Animated.spring(iconScale, {toValue: 1, tension: 70, friction: 7, useNativeDriver: true}),
        Animated.timing(iconOpacity, {toValue: 1, duration: 250, useNativeDriver: true}),
      ]),
      // Title slides up
      Animated.parallel([
        Animated.timing(titleOpacity, {toValue: 1, duration: 380, useNativeDriver: true}),
        Animated.timing(titleY, {toValue: 0, duration: 380, useNativeDriver: true}),
      ]),
      // Subtitle + button
      Animated.parallel([
        Animated.timing(subOpacity, {toValue: 1, duration: 350, useNativeDriver: true}),
        Animated.timing(btnOpacity, {toValue: 1, duration: 350, useNativeDriver: true}),
      ]),
    ]).start();

    const t = setTimeout(goHome, REDIRECT_DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  const goHome = () => {
    refresh();
    router.replace('/(tabs)/');
  };

  const glowColor = isWin ? 'rgba(249,115,22,0.22)' : 'rgba(239,68,68,0.14)';
  const iconColor = isWin ? '#f97316' : '#94a3b8';
  const iconName  = isWin ? 'trophy' : 'sad-outline';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Glow blob — top-left for WIN, top-right for LOSS */}
      <Animated.View
        style={[
          styles.glow,
          isWin ? styles.glowWin : styles.glowLoss,
          {opacity: glowOpacity, backgroundColor: glowColor},
        ]}
      />

      {/* Body */}
      <View style={styles.body}>
        {/* Icon circle */}
        <Animated.View
          style={[
            styles.iconCircle,
            isWin && styles.iconCircleWin,
            {opacity: iconOpacity, transform: [{scale: iconScale}]},
          ]}>
          <Ionicons name={iconName as any} size={46} color={iconColor} />
        </Animated.View>

        {/* Title */}
        <Animated.Text
          style={[
            styles.title,
            isWin ? styles.titleWin : styles.titleLoss,
            {opacity: titleOpacity, transform: [{translateY: titleY}]},
          ]}>
          {isWin ? 'You Won!' : 'Better Luck\nNext Time'}
        </Animated.Text>

        {/* Subtitle */}
        <Animated.Text style={[styles.sub, {opacity: subOpacity}]}>
          {isWin
            ? 'Your stats have been updated.\nKeep the streak going!'
            : 'Your stats have been updated.\nThe next win is closer than you think.'}
        </Animated.Text>

        {/* Sparkles for win */}
        {isWin && (
          <Animated.View style={[styles.sparkleRow, {opacity: subOpacity}]}>
            {['✨', '⭐', '✨'].map((s, i) => (
              <Text key={i} style={styles.sparkle}>{s}</Text>
            ))}
          </Animated.View>
        )}
      </View>

      {/* Footer */}
      <Animated.View style={[styles.footer, {opacity: btnOpacity}]}>
        <Text style={styles.redirectHint}>Redirecting to home automatically…</Text>
        <Pressable
          style={[styles.homeBtn, isWin ? styles.homeBtnWin : styles.homeBtnLoss]}
          onPress={goHome}>
          <Ionicons
            name="home-outline"
            size={18}
            color={isWin ? '#ffffff' : 'rgba(255,255,255,0.85)'}
          />
          <Text style={styles.homeBtnText}>Back to Home</Text>
        </Pressable>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK_BG,
    overflow: 'hidden',
  },

  // Glow blob
  glow: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    // iOS glow via shadow
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.8,
    shadowRadius: 80,
  },
  glowWin: {
    top: -60,
    left: -80,
    shadowColor: '#f97316',
    elevation: 0,
  },
  glowLoss: {
    top: -60,
    right: -80,
    left: undefined,
    shadowColor: '#ef4444',
    elevation: 0,
  },

  // Body
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },

  // Icon circle
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 6,
  },
  iconCircleWin: {
    borderColor: 'rgba(249,115,22,0.4)',
    shadowColor: '#f97316',
    shadowOpacity: 0.25,
    shadowRadius: 20,
  },

  // Text
  title: {
    fontSize: 40,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 48,
    fontFamily: fonts.sans,
    letterSpacing: -0.5,
  },
  titleWin: {color: '#f97316'},
  titleLoss: {color: 'rgba(255,255,255,0.75)'},

  sub: {
    fontSize: fontSizes.md,
    color: 'rgba(255,255,255,0.45)',
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 270,
    fontFamily: fonts.sans,
  },

  sparkleRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.xs,
  },
  sparkle: {fontSize: 26},

  // Footer
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    paddingTop: 8,
    gap: 10,
    alignItems: 'center',
  },
  redirectHint: {
    fontSize: fontSizes.sm,
    color: 'rgba(255,255,255,0.3)',
    fontFamily: fonts.sans,
  },
  homeBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 18,
    paddingVertical: 15,
  },
  homeBtnWin: {
    backgroundColor: '#f97316',
    shadowColor: '#f97316',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 6,
  },
  homeBtnLoss: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  homeBtnText: {
    color: '#ffffff',
    fontSize: fontSizes.body,
    fontWeight: '700',
    fontFamily: fonts.sans,
  },
});
