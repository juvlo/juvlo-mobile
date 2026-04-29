import React, {useEffect, useRef} from 'react';
import {
  Animated,
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import {ORANGE, GLOW_LAYERS, GLOW_SIZE, GLOW_DARK_MULTIPLIER} from './styles/AuthScreenStyles';

interface WelcomeScreenProps {
  onFinish: () => void;
}

export default function WelcomeScreen({onFinish}: WelcomeScreenProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const glowMult = isDark ? GLOW_DARK_MULTIPLIER : 1;

  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineTranslateY = useRef(new Animated.Value(14)).current;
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
      Animated.delay(900),
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onFinish();
    });
  }, []);

  const bg = isDark ? '#020617' : '#ffffff';
  const textColor = isDark ? '#f8fafc' : '#111827';
  const diamondColor = isDark ? '#1e293b' : '#e5e7eb';

  return (
    <Animated.View style={[styles.container, {backgroundColor: bg, opacity: screenOpacity}]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={styles.center}>
        <Animated.View
          style={[
            styles.logoWrap,
            {opacity: logoOpacity, transform: [{scale: logoScale}]},
          ]}>
          {/* Logo mark */}
          <View style={styles.logoContainer}>
            {/* Glow centered behind the logo mark */}
            <View style={styles.logoGlowWrap} pointerEvents="none">
              {GLOW_LAYERS.map((layer, i) => (
                <View
                  key={i}
                  style={{
                    position: 'absolute',
                    backgroundColor: ORANGE,
                    width: layer.size,
                    height: layer.size,
                    borderRadius: layer.size / 2,
                    opacity: layer.opacity * glowMult,
                    top: (GLOW_SIZE - layer.size) / 2,
                    left: (GLOW_SIZE - layer.size) / 2,
                  }}
                />
              ))}
            </View>
            <View style={[styles.logoDiamond, {borderColor: diamondColor}]} />
            <View style={styles.logoSquare}>
              <View style={styles.dotRow}>
                <View style={styles.dot} />
                <View style={styles.dot} />
              </View>
              <View style={styles.dotRow}>
                <View style={styles.dot} />
                <View style={styles.dot} />
              </View>
            </View>
          </View>
          <Text style={[styles.logoText, {color: textColor}]}>juvlo</Text>
        </Animated.View>

        <Animated.Text
          style={[
            styles.tagline,
            {opacity: taglineOpacity, transform: [{translateY: taglineTranslateY}]},
          ]}>
          FIND. JOIN. PLAY.
        </Animated.Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1},
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoContainer: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  logoGlowWrap: {
    position: 'absolute',
    width: 300,
    height: 300,
    top: (120 - 300) / 2,
    left: (120 - 300) / 2,
  },
  logoDiamond: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderWidth: 4,
    borderRadius: 24,
    transform: [{rotate: '45deg'}],
  },
  logoSquare: {
    width: 68,
    height: 68,
    backgroundColor: ORANGE,
    borderRadius: 16,
    transform: [{rotate: '-12deg'}],
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    shadowColor: ORANGE,
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  dotRow: {flexDirection: 'row', gap: 7},
  dot: {width: 10, height: 10, borderRadius: 5, backgroundColor: '#ffffff'},
  logoText: {
    fontSize: 44,
    fontWeight: '800',
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 12,
    fontWeight: '700',
    color: ORANGE,
    letterSpacing: 4,
  },
});
