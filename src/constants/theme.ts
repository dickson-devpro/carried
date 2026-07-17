/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

// Carried's palette, taken from the docs/carried-final.jsx prototype.
// "primary" is the cool blue used for burdens/buttons, "gold" is the warm
// honey tone used for gratitude posts, "success" is the comfort-given green.
export const Colors = {
  light: {
    text: '#26262E',
    textSecondary: '#9A9AA6',
    background: '#FAFAF7',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EBF1FD',
    cardBorder: '#EFEFE9',
    primary: '#6D93E4',
    primaryDark: '#5A81D6',
    gold: '#EFB75A',
    goldDark: '#E5A33C',
    success: '#5F9E70',
  },
  dark: {
    text: '#F5F5F2',
    textSecondary: '#9A9AA6',
    background: '#1C1C22',
    backgroundElement: '#26262E',
    backgroundSelected: '#2A3A5C',
    cardBorder: '#33333D',
    primary: '#7EA2EF',
    primaryDark: '#6D93E4',
    gold: '#F0C475',
    goldDark: '#EFB75A',
    success: '#6FAE7E',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
