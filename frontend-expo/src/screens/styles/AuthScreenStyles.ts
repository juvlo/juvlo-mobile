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
  logoDiamond: '#e5e7eb',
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
  logoDiamond: '#1e293b',
  appleBtn: '#ffffff',
  appleText: '#000000',
  googleBtn: '#0f172a',
  googleBorder: '#1e293b',
  googleText: '#f8fafc',
};

// 14 layers, 300px → 50px, each at the same tiny opacity.
// Equal steps mean the jump at every boundary is identical and small enough
// (~0.010) to fall below the perceptual threshold — no visible rings.
export const GLOW_LAYERS = Array.from({length: 14}, (_, i) => ({
  size: Math.round(300 - i * 19),
  opacity: 0.010,
}));
export const GLOW_SIZE = 300; // max layer size, used for centering math
export const GLOW_DARK_MULTIPLIER = 2.5;

// Structural styles only — no colors, so they never need to change with theme
export const styles = StyleSheet.create({
  container: {flex: 1},
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 16,
    paddingBottom: 40,
  },

  // Glow — sits inside logoContainer, centered behind the logo mark.
  // 300px wide so layers bleed well past the diamond border edge.
  logoGlowWrap: {
    position: 'absolute',
    width: 300,
    height: 300,
    top: (112 - 300) / 2,
    left: (112 - 300) / 2,
  },
  glowLayer: {
    position: 'absolute',
    backgroundColor: ORANGE,
  },

  // Logo
  logoSection: {
    alignItems: 'center',
    marginBottom: 36,
    marginTop: 24,
  },
  logoContainer: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logoDiamond: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderWidth: 4,
    borderRadius: 22,
    transform: [{rotate: '45deg'}],
  },
  logoSquare: {
    width: 60,
    height: 60,
    backgroundColor: ORANGE,
    borderRadius: 14,
    transform: [{rotate: '-12deg'}],
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: ORANGE,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  dotRow: {flexDirection: 'row', gap: 6},
  dot: {width: 9, height: 9, borderRadius: 5, backgroundColor: '#ffffff'},
  logoText: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '700',
    color: ORANGE,
    letterSpacing: 3,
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
  oauthLabel: {fontSize: 16, fontWeight: '700'},

  // Switch mode
  switchRow: {flexDirection: 'row', justifyContent: 'center', marginTop: 28},
  switchText: {fontSize: 15},
  switchLink: {fontSize: 15, fontWeight: '700', color: ORANGE},
});
