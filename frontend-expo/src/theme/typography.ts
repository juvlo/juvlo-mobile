import {Platform} from 'react-native';

const serifFamily = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia',
});

const sansFamily = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: 'System',
});

export const fonts = {
  serif: serifFamily,
  sans: sansFamily,
};

export const fontSizes = {
  xs: 10,
  sm: 12,
  md: 13,
  body: 14,
  lg: 15,
  xl: 18,
  xxl: 24,
  title: 28,
  hero: 36,
};
