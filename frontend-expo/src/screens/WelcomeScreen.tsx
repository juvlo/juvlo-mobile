import React, {useEffect, useRef} from 'react';
import {
  Animated,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
} from 'react-native';
import {ORANGE} from './styles/AuthScreenStyles';

interface WelcomeScreenProps {
  onFinish: () => void;
}

export default function WelcomeScreen({onFinish}: WelcomeScreenProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const logoScale = useRef(new Animated.Value(0.4)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(12)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {toValue: 1, friction: 6, tension: 80, useNativeDriver: true}),
        Animated.timing(logoOpacity, {toValue: 1, duration: 400, useNativeDriver: true}),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, {toValue: 1, duration: 300, useNativeDriver: true}),
        Animated.timing(textTranslateY, {toValue: 0, duration: 300, useNativeDriver: true}),
      ]),
      Animated.delay(900),
      Animated.timing(screenOpacity, {toValue: 0, duration: 350, useNativeDriver: true}),
    ]).start(() => onFinish());
  }, []);

  const bg = isDark ? '#020617' : '#ffffff';

  return (
    <Animated.View style={[styles.container, {backgroundColor: bg, opacity: screenOpacity}]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <Animated.Image
        source={require('../../assets/logo.png')}
        style={[styles.logo, {opacity: logoOpacity, transform: [{scale: logoScale}]}]}
        resizeMode="contain"
      />

      <Animated.View
        style={[
          styles.textBlock,
          {opacity: textOpacity, transform: [{translateY: textTranslateY}]},
        ]}>
        <Text style={styles.logoText}>juvlo</Text>
        <Text style={styles.tagline}>FIND. JOIN. PLAY.</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 200,
    height: 262,
  },
  textBlock: {
    alignItems: 'center',
    marginTop: -24,
  },
  logoText: {
    fontFamily: 'FredokaOne_400Regular',
    fontSize: 44,
    color: ORANGE,
    lineHeight: 50,
  },
  tagline: {
    fontFamily: 'FredokaOne_400Regular',
    fontSize: 12,
    color: ORANGE,
    letterSpacing: 3.5,
    marginTop: 2,
  },
});
