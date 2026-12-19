import type { ColorSchemeName } from 'react-native';

import type { ResolvedTheme, ThemeColors, ThemeMode } from './types';

export const THEME_MODES: readonly ThemeMode[] = [
  'light',
  'dark',
  'midnight',
  'cream',
  'auto',
] as const;

export const THEME_LABELS: Record<ThemeMode, { title: string; subtitle: string }> = {
  light: { title: 'Light', subtitle: 'Clean Apple-inspired daylight UI' },
  dark: { title: 'Dark', subtitle: 'Soft slate dark for low light' },
  midnight: { title: 'Midnight OLED', subtitle: 'True black stealth high-contrast' },
  cream: { title: 'Cream', subtitle: 'Warm paper editorial palette' },
  auto: { title: 'System Auto', subtitle: 'Matches device appearance' },
};

export const palettes: Record<ResolvedTheme, ThemeColors> = {
  light: {
    bg: '#F2F2F7',
    card: '#FFFFFF',
    cardElevated: '#FFFFFF',
    ink: '#0F172A',
    mute: '#6E7382',
    line: 'rgba(15, 23, 42, 0.08)',
    accent: '#4F46E5',
    accentGradientStart: '#6366F1',
    accentGradientEnd: '#4338CA',
    accentTint: 'rgba(79, 70, 229, 0.11)',
    sun: '#F59E0B',
    ok: '#10B981',
    bad: '#EF4444',
    onAccent: '#FFFFFF',
    tabBarBg: 'rgba(255, 255, 255, 0.84)',
    veil: 'rgba(15, 23, 42, 0.42)',
    statusBarStyle: 'dark',
  },
  dark: {
    bg: '#101116',
    card: '#1C1D24',
    cardElevated: '#262832',
    ink: '#F8FAFC',
    mute: '#94A3B8',
    line: 'rgba(255, 255, 255, 0.09)',
    accent: '#6366F1',
    accentGradientStart: '#818CF8',
    accentGradientEnd: '#4F46E5',
    accentTint: 'rgba(99, 102, 241, 0.18)',
    sun: '#FBBF24',
    ok: '#34D399',
    bad: '#F87171',
    onAccent: '#FFFFFF',
    tabBarBg: 'rgba(28, 29, 36, 0.84)',
    veil: 'rgba(0, 0, 0, 0.65)',
    statusBarStyle: 'light',
  },
  midnight: {
    bg: '#000000',
    card: '#0E0E10',
    cardElevated: '#18181B',
    ink: '#FFFFFF',
    mute: '#8E8E93',
    line: 'rgba(255, 255, 255, 0.12)',
    accent: '#818CF8',
    accentGradientStart: '#A5B4FC',
    accentGradientEnd: '#6366F1',
    accentTint: 'rgba(129, 140, 248, 0.18)',
    sun: '#FFD60A',
    ok: '#30D158',
    bad: '#FF453A',
    onAccent: '#000000',
    tabBarBg: 'rgba(14, 14, 16, 0.86)',
    veil: 'rgba(0, 0, 0, 0.78)',
    statusBarStyle: 'light',
  },
  cream: {
    bg: '#F7F3EB',
    card: '#FFFFFF',
    cardElevated: '#EFE9DC',
    ink: '#1C1917',
    mute: '#78716C',
    line: 'rgba(28, 25, 23, 0.08)',
    accent: '#EA580C',
    accentGradientStart: '#F97316',
    accentGradientEnd: '#C2410C',
    accentTint: 'rgba(234, 88, 12, 0.12)',
    sun: '#D97706',
    ok: '#059669',
    bad: '#DC2626',
    onAccent: '#FFFFFF',
    tabBarBg: 'rgba(255, 255, 255, 0.88)',
    veil: 'rgba(28, 25, 23, 0.44)',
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
  tabletMaxWidth: 700,
  minTouchTarget: 44,
} as const;

export const radius = {
  sm: 12,
  row: 16,
  card: 18,
  cardLg: 22,
  sheet: 28,
  pill: 999,
} as const;

export const typography = {
  largeTitle: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700' as const,
    letterSpacing: -0.7,
  },
  title2: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  section: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600' as const,
    letterSpacing: 0.4,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '400' as const,
  },
  bodyStrong: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600' as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400' as const,
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600' as const,
  },
} as const;

export function isThemeMode(value: unknown): value is ThemeMode {
  return (
    value === 'light' ||
    value === 'dark' ||
    value === 'midnight' ||
    value === 'cream' ||
    value === 'auto'
  );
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
