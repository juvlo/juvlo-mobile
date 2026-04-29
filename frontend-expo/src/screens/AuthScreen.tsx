import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import Svg, {Path} from 'react-native-svg';
import {useRouter} from 'expo-router';
import {
  styles,
  lightTheme,
  darkTheme,
  GLOW_LAYERS,
  GLOW_SIZE,
  GLOW_DARK_MULTIPLIER,
} from './styles/AuthScreenStyles';
import {useAuth} from '../context/AuthContext';

type AuthMode = 'login' | 'signup';

export default function AuthScreen() {
  const {login} = useAuth();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const c = isDark ? darkTheme : lightTheme;
  const glowMult = isDark ? GLOW_DARK_MULTIPLIER : 1;

  const [mode, setMode] = useState<AuthMode>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  const isLoginValid = email.length > 0 && password.length > 0;
  const isSignupValid =
    firstName.length > 0 &&
    lastName.length > 0 &&
    userName.length > 0 &&
    email.length > 0 &&
    password.length >= 8 &&
    password === confirmPassword;

  const canSubmit = mode === 'login' ? isLoginValid : isSignupValid;

  const handleSubmit = () => {
    const urlMapping = {
      signup: apiUrl + '/api/auth/signup',
      login: apiUrl + '/api/auth/login',
    };
    const bodyMapping = {
      signup: {firstName, lastName, userName, email, password, confirmPassword},
      login: {email, password},
    };

    setIsLoading(true);
    fetch(urlMapping[mode], {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(bodyMapping[mode]),
    })
      .then(async res => {
        const data = await res.json();
        if (!res.ok) {
          Alert.alert('Error', data.message || 'Something went wrong. Please try again.');
          return;
        }
        if (mode === 'signup') {
          Alert.alert(
            'Account Created',
            'Your account was created successfully. Please sign in.',
            [{text: 'OK', onPress: () => switchMode('login')}],
          );
        } else {
          await login(data.token, data.account, data.profile);
          router.replace('/(tabs)');
        }
      })
      .catch(() => {
        Alert.alert('Network Error', 'Could not connect to the server. Please check your connection.');
      })
      .finally(() => setIsLoading(false));
  };

  const handleGoogleAuth = () => {
    // TODO: Google OAuth flow
  };

  const handleAppleAuth = () => {
    // TODO: Apple OAuth flow
  };

  const resetForm = () => {
    setFirstName('');
    setLastName('');
    setUserName('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
  };

  const switchMode = (newMode: AuthMode) => {
    resetForm();
    setMode(newMode);
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: c.surface,
      borderColor: c.border,
      color: c.text,
    },
  ];

  return (
    <SafeAreaView style={[styles.container, {backgroundColor: c.bg}]} edges={['top']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>

          {/* Logo */}
          <View style={styles.logoSection}>
            <View style={styles.logoContainer}>
              {/* Glow sits behind everything, centered on the logo mark */}
              <View style={styles.logoGlowWrap} pointerEvents="none">
                {GLOW_LAYERS.map((layer, i) => (
                  <View
                    key={i}
                    style={[
                      styles.glowLayer,
                      {
                        width: layer.size,
                        height: layer.size,
                        borderRadius: layer.size / 2,
                        opacity: layer.opacity * glowMult,
                        top: (GLOW_SIZE - layer.size) / 2,
                        left: (GLOW_SIZE - layer.size) / 2,
                      },
                    ]}
                  />
                ))}
              </View>
              <View style={[styles.logoDiamond, {borderColor: c.logoDiamond}]} />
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
            <Text style={[styles.logoText, {color: c.text}]}>juvlo</Text>
            <Text style={styles.tagline}>FIND. JOIN. PLAY.</Text>
          </View>

          {/* Signup-only fields */}
          {mode === 'signup' && (
            <>
              <View style={styles.nameRow}>
                <TextInput
                  style={[inputStyle, styles.nameInput]}
                  placeholder="First name"
                  placeholderTextColor={c.placeholder}
                  value={firstName}
                  onChangeText={setFirstName}
                  autoCapitalize="words"
                />
                <TextInput
                  style={[inputStyle, styles.nameInput]}
                  placeholder="Last name"
                  placeholderTextColor={c.placeholder}
                  value={lastName}
                  onChangeText={setLastName}
                  autoCapitalize="words"
                />
              </View>
              <TextInput
                style={inputStyle}
                placeholder="Username"
                placeholderTextColor={c.placeholder}
                value={userName}
                onChangeText={setUserName}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </>
          )}

          <TextInput
            style={inputStyle}
            placeholder="Email address"
            placeholderTextColor={c.placeholder}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextInput
            style={inputStyle}
            placeholder={mode === 'signup' ? 'Password (8+ characters)' : 'Password'}
            placeholderTextColor={c.placeholder}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          {mode === 'signup' && (
            <>
              <TextInput
                style={[
                  inputStyle,
                  confirmPassword.length > 0 && confirmPassword !== password && {borderColor: c.error},
                ]}
                placeholder="Confirm password"
                placeholderTextColor={c.placeholder}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
              />
              {confirmPassword.length > 0 && confirmPassword !== password && (
                <Text style={[styles.errorText, {color: c.error}]}>Passwords don't match</Text>
              )}
            </>
          )}

          {/* Submit */}
          <Pressable
            style={({pressed}) => [
              styles.submitBtn,
              (!canSubmit || isLoading) && styles.submitBtnDisabled,
              pressed && canSubmit && !isLoading && {opacity: 0.88},
            ]}
            onPress={handleSubmit}
            disabled={!canSubmit || isLoading}>
            {isLoading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitLabel}>
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </Text>
            )}
          </Pressable>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, {backgroundColor: c.divider}]} />
            <Text style={[styles.dividerText, {color: c.muted}]}>OR</Text>
            <View style={[styles.dividerLine, {backgroundColor: c.divider}]} />
          </View>

          {/* Apple (iOS only) */}
          {Platform.OS === 'ios' && (
            <Pressable
              style={({pressed}) => [
                styles.oauthBtn,
                styles.oauthBtnAppleShadow,
                {backgroundColor: c.appleBtn},
                pressed && {opacity: 0.85},
              ]}
              onPress={handleAppleAuth}>
              <Ionicons name="logo-apple" size={20} color={c.appleText} />
              <Text style={[styles.oauthLabel, {color: c.appleText}]}>Continue with Apple</Text>
            </Pressable>
          )}

          {/* Google */}
          <Pressable
            style={({pressed}) => [
              styles.oauthBtn,
              {
                backgroundColor: c.googleBtn,
                borderWidth: 1.5,
                borderColor: c.googleBorder,
              },
              pressed && {opacity: 0.85},
            ]}
            onPress={handleGoogleAuth}>
            <Svg width={20} height={20} viewBox="0 0 24 24">
              <Path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <Path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <Path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <Path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </Svg>
            <Text style={[styles.oauthLabel, {color: c.googleText}]}>Continue with Google</Text>
          </Pressable>

          {/* Switch mode */}
          <View style={styles.switchRow}>
            <Text style={[styles.switchText, {color: c.muted}]}>
              {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
            </Text>
            <Pressable onPress={() => switchMode(mode === 'login' ? 'signup' : 'login')}>
              <Text style={styles.switchLink}>
                {mode === 'login' ? ' Sign Up' : ' Sign In'}
              </Text>
            </Pressable>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
