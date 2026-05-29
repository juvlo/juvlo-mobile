import {StyleSheet} from 'react-native';

export const ORANGE = '#f97316';

export const lightTheme = {
  bg: '#ffffff',
  surface: '#f9fafb',
  border: '#e5e7eb',
  text: '#111827',
  muted: '#9ca3af',
  placeholder: '#9ca3af',
  divider: '#e5e7eb',
  error: '#dc2626',
  appleBtn: '#000000',
  appleText: '#ffffff',
  googleBtn: '#ffffff',
  googleBorder: '#e5e7eb',
  googleText: '#111827',
};

export const darkTheme = {
  bg: '#020617',
  surface: '#0f172a',
  border: '#1e293b',
  text: '#f8fafc',
  muted: '#64748b',
  placeholder: '#475569',
  divider: '#1e293b',
  error: '#f87171',
  appleBtn: '#ffffff',
  appleText: '#000000',
  googleBtn: '#0f172a',
  googleBorder: '#1e293b',
  googleText: '#f8fafc',
};

export const styles = StyleSheet.create({
  container: {flex: 1},
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 16,
    paddingBottom: 40,
  },

  // Logo section — full logo image, no cropping
  logoSection: {
    alignItems: 'center',
    marginBottom: 28,
    marginTop: 8,
  },
  logoImage: {
    width: 200,
    height: 262,
  },
  logoText: {
    fontFamily: 'FredokaOne_400Regular',
    fontSize: 38,
    color: ORANGE,
    marginTop: -24,
    lineHeight: 42,
  },
  tagline: {
    fontFamily: 'FredokaOne_400Regular',
    fontSize: 11,
    color: ORANGE,
    letterSpacing: 3.5,
    marginTop: 2,
  },

  // Inputs
  input: {
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 16,
    marginBottom: 12,
  },
  // Applied on focus — orange border + subtle glow matching draft's focus:ring-orange-500
  inputFocused: {
    shadowColor: ORANGE,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  nameRow: {flexDirection: 'row', gap: 10},
  nameInput: {flex: 1},
  errorText: {fontSize: 13, marginTop: -8, marginBottom: 12},

  // Submit
  submitBtn: {
    backgroundColor: ORANGE,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
    shadowColor: ORANGE,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  submitBtnDisabled: {opacity: 0.4},
  submitBtnPressed: {opacity: 0.88, transform: [{scale: 0.98}]},
  submitLabel: {fontSize: 17, fontWeight: '700', color: '#ffffff'},

  // Divider
  dividerRow: {flexDirection: 'row', alignItems: 'center', marginVertical: 24},
  dividerLine: {flex: 1, height: 1},
  dividerText: {marginHorizontal: 16, fontSize: 13, fontWeight: '600'},

  // OAuth
  oauthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
  oauthBtnAppleShadow: {
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  oauthBtnPressed: {opacity: 0.85, transform: [{scale: 0.98}]},
  oauthLabel: {fontSize: 16, fontWeight: '700'},

  // Switch mode
  switchRow: {flexDirection: 'row', justifyContent: 'center', marginTop: 28},
  switchText: {fontSize: 15},
  switchLink: {fontSize: 15, fontWeight: '700', color: ORANGE},
});
