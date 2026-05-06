import {useColorScheme} from 'react-native';

export const lightColors = {
  bg: '#f9fafb',
  bg2: '#f3f4f6',
  surface: '#ffffff',
  surface2: '#f9fafb',
  border: '#e5e7eb',
  border2: '#d1d5db',
  accent: '#f97316',
  accentLight: '#fff7ed',
  accentDark: '#ea580c',
  amber: '#f59e0b',
  amberLight: '#fef3c7',
  red: '#dc2626',
  redLight: '#fee2e2',
  green: '#22c55e',
  text: '#111827',
  text2: '#4b5563',
  muted: '#9ca3af',
  white: '#ffffff',
  black: '#000000',
  overlay: 'rgba(0, 0, 0, 0.4)',
};

export const darkColors: typeof lightColors = {
  bg: '#020617',
  bg2: '#0f172a',
  surface: '#0f172a',
  surface2: '#1e293b',
  border: '#1e293b',
  border2: '#334155',
  accent: '#f97316',
  accentLight: 'rgba(249, 115, 22, 0.15)',
  accentDark: '#ea580c',
  amber: '#f59e0b',
  amberLight: 'rgba(245, 158, 11, 0.15)',
  red: '#ef4444',
  redLight: 'rgba(239, 68, 68, 0.15)',
  green: '#22c55e',
  text: '#f8fafc',
  text2: '#94a3b8',
  muted: '#64748b',
  white: '#ffffff',
  black: '#000000',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

// Legacy export — keeps existing StyleSheet.create usages light-mode only (until migrated)
export const colors = lightColors;

export type Colors = typeof lightColors;

export function useColors(): Colors {
  const scheme = useColorScheme();
  return scheme === 'dark' ? darkColors : lightColors;
}
