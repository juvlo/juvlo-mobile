import React, {useState} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {colors, fonts, fontSizes, spacing, radii} from '../theme';

type AuthMode = 'login' | 'signup';

export default function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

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
    // TODO: connect to backend auth API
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

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logoEmoji}>♟️</Text>
          <Text style={styles.logoText}>
            Board Game <Text style={styles.logoAccent}>Nights</Text>
          </Text>
        </View>

        {/* Title */}
        <Text style={styles.title}>
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </Text>
        <Text style={styles.subtitle}>
          {mode === 'login'
            ? 'Sign in to find games near you'
            : 'Join the community and start playing'}
        </Text>

        {/* OAuth Buttons */}
        <Pressable
          style={({pressed}) => [
            styles.oauthBtn,
            pressed && styles.oauthBtnPressed,
          ]}
          onPress={handleGoogleAuth}>
          <Text style={styles.oauthIcon}>G</Text>
          <Text style={styles.oauthLabel}>Continue with Google</Text>
        </Pressable>

        <Pressable
          style={({pressed}) => [
            styles.oauthBtn,
            pressed && styles.oauthBtnPressed,
          ]}
          onPress={handleAppleAuth}>
          <Ionicons name="logo-apple" size={20} color={colors.text} style={styles.oauthIconWrap} />
          <Text style={styles.oauthLabel}>Continue with Apple</Text>
        </Pressable>

        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Signup extra fields */}
        {mode === 'signup' && (
          <>
            <View style={styles.nameRow}>
              <View style={styles.nameField}>
                <Text style={styles.label}>FIRST NAME</Text>
                <TextInput
                  style={styles.input}
                  placeholder="First"
                  placeholderTextColor={colors.border2}
                  value={firstName}
                  onChangeText={setFirstName}
                  autoCapitalize="words"
                />
              </View>
              <View style={styles.nameField}>
                <Text style={styles.label}>LAST NAME</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Last"
                  placeholderTextColor={colors.border2}
                  value={lastName}
                  onChangeText={setLastName}
                  autoCapitalize="words"
                />
              </View>
            </View>

            <Text style={styles.label}>USERNAME</Text>
            <TextInput
              style={styles.input}
              placeholder="@your_username"
              placeholderTextColor={colors.border2}
              value={userName}
              onChangeText={setUserName}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </>
        )}

        {/* Email */}
        <Text style={styles.label}>EMAIL</Text>
        <TextInput
          style={styles.input}
          placeholder="your@email.com"
          placeholderTextColor={colors.border2}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        {/* Password */}
        <Text style={styles.label}>PASSWORD</Text>
        <TextInput
          style={styles.input}
          placeholder={mode === 'signup' ? 'Min 8 characters' : 'Your password'}
          placeholderTextColor={colors.border2}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {/* Confirm Password (signup only) */}
        {mode === 'signup' && (
          <>
            <Text style={styles.label}>CONFIRM PASSWORD</Text>
            <TextInput
              style={[
                styles.input,
                confirmPassword.length > 0 &&
                  confirmPassword !== password &&
                  styles.inputError,
              ]}
              placeholder="Repeat your password"
              placeholderTextColor={colors.border2}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />
            {confirmPassword.length > 0 && confirmPassword !== password && (
              <Text style={styles.errorText}>Passwords don't match</Text>
            )}
          </>
        )}

        {/* Submit */}
        <Pressable
          style={({pressed}) => [
            styles.submitBtn,
            !canSubmit && styles.submitBtnDisabled,
            pressed && canSubmit && styles.submitBtnPressed,
          ]}
          onPress={handleSubmit}
          disabled={!canSubmit}>
          <Text style={styles.submitLabel}>
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </Text>
        </Pressable>

        {/* Switch mode */}
        <View style={styles.switchRow}>
          <Text style={styles.switchText}>
            {mode === 'login'
              ? "Don't have an account?"
              : 'Already have an account?'}
          </Text>
          <Pressable
            onPress={() =>
              switchMode(mode === 'login' ? 'signup' : 'login')
            }>
            <Text style={styles.switchLink}>
              {mode === 'login' ? ' Sign Up' : ' Sign In'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.huge,
    paddingBottom: spacing.xxxl,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xxxl,
  },
  logoEmoji: {
    fontSize: 44,
    marginBottom: spacing.sm,
  },
  logoText: {
    fontFamily: fonts.serif,
    fontSize: 26,
    color: colors.accentDark,
    letterSpacing: -0.5,
  },
  logoAccent: {
    fontStyle: 'italic',
    color: colors.amber,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: fontSizes.title,
    color: colors.accentDark,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.md,
    color: colors.muted,
    marginBottom: spacing.xxl,
    lineHeight: 20,
  },
  oauthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  oauthBtnPressed: {
    backgroundColor: colors.bg2,
  },
  oauthIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    width: 28,
    textAlign: 'center',
  },
  oauthIconWrap: {
    width: 28,
    textAlign: 'center',
  },
  oauthLabel: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.lg,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
    textAlign: 'center',
    marginRight: 28,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.xl,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    marginHorizontal: spacing.md,
    fontFamily: fonts.sans,
    fontSize: fontSizes.md,
    color: colors.muted,
  },
  label: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
    letterSpacing: 1,
    marginBottom: 7,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontFamily: fonts.sans,
    fontSize: fontSizes.lg,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  inputError: {
    borderColor: colors.red,
  },
  errorText: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.sm,
    color: colors.red,
    marginTop: -spacing.md,
    marginBottom: spacing.lg,
  },
  nameRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  nameField: {
    flex: 1,
  },
  submitBtn: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  submitBtnDisabled: {
    opacity: 0.35,
  },
  submitBtnPressed: {
    opacity: 0.88,
  },
  submitLabel: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.white,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  switchText: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.md,
    color: colors.muted,
  },
  switchLink: {
    fontFamily: fonts.sans,
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.accent,
  },
});
