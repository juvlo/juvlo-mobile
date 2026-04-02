import React, {useEffect, useRef} from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  View,
  Dimensions,
} from 'react-native';
import {colors, fonts, fontSizes, spacing} from '../theme';

const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

interface WelcomeScreenProps {
  onFinish: () => void;
}

export default function WelcomeScreen({onFinish}: WelcomeScreenProps) {
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineTranslateY = useRef(new Animated.Value(14)).current;
  const diceOpacity = useRef(new Animated.Value(0)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 80,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(diceOpacity, {
        toValue: 0.12,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(taglineTranslateY, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(800),
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onFinish();
    });
  }, []);

  return (
    <Animated.View style={[styles.container, {opacity: screenOpacity}]}>
      {/* Scattered dice background */}
      <Animated.View style={[styles.diceField, {opacity: diceOpacity}]}>
        {DICE_FACES.concat(DICE_FACES, DICE_FACES).map((face, i) => (
          <Text
            key={i}
            style={[
              styles.diceIcon,
              {
                left: `${((i * 73 + 17) % 90) + 5}%`,
                top: `${((i * 47 + 11) % 85) + 5}%`,
                fontSize: 20 + (i % 4) * 8,
                transform: [{rotate: `${(i * 37) % 360}deg`}],
              },
            ]}>
            {face}
          </Text>
        ))}
      </Animated.View>

      {/* Center content */}
      <View style={styles.center}>
        <Animated.View
          style={[
            styles.logoWrap,
            {
              opacity: logoOpacity,
              transform: [{scale: logoScale}],
            },
          ]}>
          <Text style={styles.logoEmoji}>♟️</Text>
          <Text style={styles.logoText}>
            Board Game{'\n'}
            <Text style={styles.logoAccent}>Nights</Text>
          </Text>
        </Animated.View>

        <Animated.Text
          style={[
            styles.tagline,
            {
              opacity: taglineOpacity,
              transform: [{translateY: taglineTranslateY}],
            },
          ]}>
          Find games. Reserve your spot. Track your wins.
        </Animated.Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  diceField: {
    ...StyleSheet.absoluteFillObject,
  },
  diceIcon: {
    position: 'absolute',
    color: colors.accentDark,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logoEmoji: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  logoText: {
    fontFamily: fonts.serif,
    fontSize: 42,
    lineHeight: 48,
    color: colors.accentDark,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  logoAccent: {
    fontStyle: 'italic',
    color: colors.amber,
  },
  tagline: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.lg,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 22,
  },
});
