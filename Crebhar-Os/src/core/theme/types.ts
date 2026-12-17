export type ThemeMode = 'light' | 'dark' | 'auto' | 'cream';

export type ResolvedTheme = 'light' | 'dark' | 'cream';

export interface ThemeColors {
  bg: string;
  card: string;
  cardElevated: string;
  ink: string;
  mute: string;
  line: string;
  accent: string;
  accentGradientStart: string;
  accentGradientEnd: string;
  accentTint: string;
  sun: string;
  ok: string;
  bad: string;
  onAccent: string;
  tabBarBg: string;
  veil: string;
  statusBarStyle: 'light' | 'dark';
}
