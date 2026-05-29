import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import Svg, {Path} from 'react-native-svg';
import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {styles, lightTheme, darkTheme, ORANGE} from './styles/AuthScreenStyles';
import {useAuth} from '../context/AuthContext';

type AuthMode = 'login' | 'signup';
type OAuthProvider = 'google' | 'apple';
const OAUTH_PROVIDER_KEY = 'pending_oauth_provider';
const OAUTH_REDIRECT_KEY = 'pending_oauth_redirect';

export default function AuthScreen() {
  const {login} = useAuth();
  const router = useRouter();
  const {redirect} = useLocalSearchParams<{redirect?: string}>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const c = isDark ? darkTheme : lightTheme;

  const [mode, setMode] = useState<AuthMode>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [oauthProvider, setOauthProvider] = useState<OAuthProvider | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

  const isLoginValid = email.length > 0 && password.length > 0;
  const isSignupValid =
    firstName.length > 0 &&
    lastName.length > 0 &&
    userName.length > 0 &&
    email.length > 0 &&
    password.length >= 8 &&
    password === confirmPassword;

  const canSubmit = mode === 'login' ? isLoginValid : isSignupValid;
  const nextPath = typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect
    : '/(tabs)';

  const getOAuthParams = (url: string) => {
    const query = url.includes('?') ? url.split('?')[1].split('#')[0] : '';
    const hash = url.includes('#') ? url.split('#')[1] : '';
    return new URLSearchParams([query, hash].filter(Boolean).join('&'));
  };

  const finishSupabaseOAuth = useCallback(async (url: string) => {
    const params = getOAuthParams(url);
    const error = params.get('error_description') || params.get('error');
    const accessToken = params.get('access_token');
    const storedProvider = await SecureStore.getItemAsync(OAUTH_PROVIDER_KEY);
    const provider = oauthProvider || (storedProvider === 'google' || storedProvider === 'apple' ? storedProvider : null);

    if (error) {
      await SecureStore.deleteItemAsync(OAUTH_PROVIDER_KEY);
      await SecureStore.deleteItemAsync(OAUTH_REDIRECT_KEY);
      setOauthProvider(null);
      setIsLoading(false);
      Alert.alert('OAuth Error', error);
      return;
    }

    if (!accessToken || !provider) {
      return;
    }

    try {
      const res = await fetch(`${apiUrl}/api/auth/oauth/supabase`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({accessToken, provider}),
      });
      const data = await res.json();

      if (!res.ok) {
        Alert.alert('Error', data.message || 'Could not complete OAuth sign in.');
        return;
      }

      await login(data.token, data.account, data.profile);
      router.replace(nextPath as any);
    } catch {
      Alert.alert('Network Error', 'Could not connect to the server. Please check your connection.');
    } finally {
      await SecureStore.deleteItemAsync(OAUTH_PROVIDER_KEY);
      await SecureStore.deleteItemAsync(OAUTH_REDIRECT_KEY);
      setOauthProvider(null);
      setIsLoading(false);
    }
  }, [apiUrl, login, nextPath, oauthProvider, router]);

  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({url}) => {
      finishSupabaseOAuth(url);
    });

    Linking.getInitialURL().then(url => {
      if (url) finishSupabaseOAuth(url);
    });

    return () => subscription.remove();
  }, [finishSupabaseOAuth]);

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
          router.replace(nextPath as any);
        }
      })
      .catch(() => {
        Alert.alert('Network Error', 'Could not connect to the server. Please check your connection.');
      })
      .finally(() => setIsLoading(false));
  };

  const handleSupabaseOAuth = async (provider: OAuthProvider) => {
    if (!supabaseUrl) {
      Alert.alert('Missing Configuration', 'EXPO_PUBLIC_SUPABASE_URL is required for OAuth.');
      return;
    }

    setOauthProvider(provider);
    setIsLoading(true);
    await SecureStore.setItemAsync(OAUTH_PROVIDER_KEY, provider);
    await SecureStore.setItemAsync(OAUTH_REDIRECT_KEY, nextPath);

    const redirectTo = Linking.createURL('auth/callback');
    const authUrl = `${supabaseUrl.replace(/\/$/, '')}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(redirectTo)}`;

    try {
      const supported = await Linking.canOpenURL(authUrl);
      if (!supported) {
        throw new Error('OAuth URL cannot be opened');
      }

      await Linking.openURL(authUrl);
    } catch {
      await SecureStore.deleteItemAsync(OAUTH_PROVIDER_KEY);
      await SecureStore.deleteItemAsync(OAUTH_REDIRECT_KEY);
      setOauthProvider(null);
      setIsLoading(false);
      Alert.alert('OAuth Error', `Could not start ${provider === 'google' ? 'Google' : 'Apple'} sign in.`);
    }
  };

  const handleGoogleAuth = () => {
    handleSupabaseOAuth('google');
  };

  const handleAppleAuth = () => {
    handleSupabaseOAuth('apple');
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

  const inputStyle = (field: string, extra?: object) => [
    styles.input,
    {
      backgroundColor: c.surface,
      borderColor: focusedField === field ? ORANGE : c.border,
      color: c.text,
      ...(focusedField === field && styles.inputFocused),
    },
    extra,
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
            <Image
              source={require('../../assets/logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
            <Text style={styles.logoText}>juvlo</Text>
            <Text style={styles.tagline}>FIND. JOIN. PLAY.</Text>
          </View>

          {/* Signup-only fields */}
          {mode === 'signup' && (
            <>
              <View style={styles.nameRow}>
                <TextInput
                  style={[inputStyle('firstName'), styles.nameInput]}
                  placeholder="First name"
                  placeholderTextColor={c.placeholder}
                  value={firstName}
                  onChangeText={setFirstName}
                  onFocus={() => setFocusedField('firstName')}
                  onBlur={() => setFocusedField(null)}
                  autoCapitalize="words"
                />
                <TextInput
                  style={[inputStyle('lastName'), styles.nameInput]}
                  placeholder="Last name"
                  placeholderTextColor={c.placeholder}
                  value={lastName}
                  onChangeText={setLastName}
                  onFocus={() => setFocusedField('lastName')}
                  onBlur={() => setFocusedField(null)}
                  autoCapitalize="words"
                />
              </View>
              <TextInput
                style={inputStyle('userName')}
                placeholder="Username"
                placeholderTextColor={c.placeholder}
                value={userName}
                onChangeText={setUserName}
                onFocus={() => setFocusedField('userName')}
                onBlur={() => setFocusedField(null)}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </>
          )}

          <TextInput
            style={inputStyle('email')}
            placeholder="Email address"
            placeholderTextColor={c.placeholder}
            value={email}
            onChangeText={setEmail}
            onFocus={() => setFocusedField('email')}
            onBlur={() => setFocusedField(null)}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextInput
            style={inputStyle('password')}
            placeholder={mode === 'signup' ? 'Password (8+ characters)' : 'Password'}
            placeholderTextColor={c.placeholder}
            value={password}
            onChangeText={setPassword}
            onFocus={() => setFocusedField('password')}
            onBlur={() => setFocusedField(null)}
            secureTextEntry
          />

          {mode === 'signup' && (
            <>
              <TextInput
                style={inputStyle('confirmPassword', {
                  ...(confirmPassword.length > 0 && confirmPassword !== password && {borderColor: c.error}),
                })}
                placeholder="Confirm password"
                placeholderTextColor={c.placeholder}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                onFocus={() => setFocusedField('confirmPassword')}
                onBlur={() => setFocusedField(null)}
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
              pressed && canSubmit && !isLoading && styles.submitBtnPressed,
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
                pressed && styles.oauthBtnPressed,
              ]}
              onPress={handleAppleAuth}
              disabled={isLoading}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill={c.appleText}>
                <Path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.62-1.496 3.6-2.998 1.14-1.675 1.606-3.296 1.624-3.376-.039-.013-3.156-1.213-3.181-4.825-.026-3.041 2.484-4.52 2.597-4.59-1.425-2.083-3.626-2.368-4.41-2.42-1.924-.22-3.79 1.146-4.515 1.146zM15.116 4.341c.828-1.002 1.385-2.396 1.233-3.784-1.183.047-2.639.785-3.493 1.812-.767.906-1.405 2.333-1.225 3.693 1.317.102 2.656-.723 3.485-1.721z" />
              </Svg>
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
              pressed && styles.oauthBtnPressed,
            ]}
            onPress={handleGoogleAuth}
            disabled={isLoading}>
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
