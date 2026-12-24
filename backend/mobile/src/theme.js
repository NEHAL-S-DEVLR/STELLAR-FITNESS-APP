import { Platform } from 'react-native';

// Colors + spacing scale — matches the real Stellar Fitness Club brand used
// on the website and admin dashboard (styles.css: pure black surfaces,
// blue-500 accent), not a generic starter palette.
export const colors = {
  bg:         '#000000',
  surface:    '#09090B',
  surfaceVar: '#18181B',
  surfaceHi:  '#27272A',
  primary:    '#3B82F6',
  primaryContainer:   '#1D4ED8',
  onPrimary:  '#FFFFFF',
  onPrimaryContainer: '#DBEAFE',
  onSurface:  '#F4F4F5',
  onSurfaceVar: '#A1A1AA',
  outline:    '#71717A',
  outlineVar: '#3F3F46',
  error:      '#F87171',
  success:    '#34D399',
  warning:    '#FBBF24',
  info:       '#60A5FA',
};

export const radius = { xs: 8, sm: 12, md: 16, lg: 20, xl: 28, full: 999 };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

// Figures — weights, money, set counts — line up only in a monospace face.
// These used to say 'Menlo', which exists on macOS and on iOS but not on
// Android, where it silently fell back to the proportional default and the
// columns stopped lining up for most of the people using the app.
export const fonts = {
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
};
