import type { ColorSchemeName } from 'react-native';

import type { ResolvedTheme, ThemeColors, ThemeMode } from './types';

export const THEME_MODES: readonly ThemeMode[] = ['light', 'dark', 'auto', 'cream'] as const;

export const THEME_LABELS: Record<ThemeMode, { title: string; subtitle: string }> = {
  light: { title: 'Light', subtitle: 'Saaf iOS style (Default)' },
  dark: { title: 'Dark', subtitle: 'Raat me aankhon ke liye aaram' },
  auto: { title: 'Auto', subtitle: 'Phone system setting ke hisaab se' },
  cream: { title: 'Cream', subtitle: 'LifeOS warm editorial look' },
};

export const palettes: Record<ResolvedTheme, ThemeColors> = {
  light: {
    bg: '#F2F2F7',
    card: '#FFFFFF',
    cardElevated: '#FFFFFF',
    ink: '#1C1B2E',
    mute: '#85859A',
    line: 'rgba(28, 27, 46, 0.08)',
    accent: '#5B4BFF',
    accentGradientStart: '#7B6CFF',
    accentGradientEnd: '#4636E8',
    accentTint: 'rgba(91, 75, 255, 0.12)',
    sun: '#FF9F1C',
    ok: '#2EC4A0',
    bad: '#FF4D6A',
    onAccent: '#FFFFFF',
    tabBarBg: 'rgba(255, 255, 255, 0.80)',
    veil: 'rgba(10, 10, 20, 0.45)',
    statusBarStyle: 'dark',
  },
  dark: {
    bg: '#0E0E16',
    card: '#1A1A26',
    cardElevated: '#232334',
    ink: '#F4F4FA',
    mute: '#8F8FA3',
    line: 'rgba(255, 255, 255, 0.09)',
    accent: '#5B4BFF',
    accentGradientStart: '#7B6CFF',
    accentGradientEnd: '#4636E8',
    accentTint: 'rgba(123, 108, 255, 0.18)',
    sun: '#FF9F1C',
    ok: '#2EC4A0',
    bad: '#FF4D6A',
    onAccent: '#FFFFFF',
    tabBarBg: 'rgba(26, 26, 38, 0.82)',
    veil: 'rgba(0, 0, 0, 0.62)',
    statusBarStyle: 'light',
  },
  cream: {
    bg: '#FAF6EE',
    card: '#FFFFFF',
    cardElevated: '#F5EFE2',
    ink: '#14213D',
    mute: '#6B7385',
    line: 'rgba(20, 33, 61, 0.08)',
    accent: '#FF7A1A',
    accentGradientStart: '#FF9342',
    accentGradientEnd: '#E8650A',
    accentTint: 'rgba(255, 122, 26, 0.13)',
    sun: '#FF9F1C',
    ok: '#2E9E6B',
    bad: '#D64550',
    onAccent: '#FFFFFF',
    tabBarBg: 'rgba(255, 255, 255, 0.88)',
    veil: 'rgba(20, 33, 61, 0.42)',
    statusBarStyle: 'dark',
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  screenPadding: 20,
  tabletMaxWidth: 680,
  minTouchTarget: 44,
} as const;

export const radius = {
  sm: 12,
  row: 18,
  card: 20,
  cardLg: 22,
  sheet: 28,
  pill: 999,
} as const;

export const typography = {
  largeTitle: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '800' as const,
    letterSpacing: -0.8,
  },
  title2: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  section: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '500' as const,
  },
  bodyStrong: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600' as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600' as const,
  },
} as const;

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'auto' || value === 'cream';
}

export function resolveThemeMode(
  mode: ThemeMode,
  systemScheme: ColorSchemeName | null | undefined
): ResolvedTheme {
  if (mode === 'auto') {
    return systemScheme === 'dark' ? 'dark' : 'light';
  }
  return mode;
}
