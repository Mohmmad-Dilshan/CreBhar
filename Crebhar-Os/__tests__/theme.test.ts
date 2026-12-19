import {
  isThemeMode,
  palettes,
  resolveThemeMode,
  spacing,
  THEME_LABELS,
  THEME_MODES,
} from '../src/core/theme/tokens';
import type { ResolvedTheme, ThemeColors } from '../src/core/theme/types';

describe('theme tokens and resolution', () => {
  it('supports Light, Dark, Midnight, Cream, and Auto modes', () => {
    expect(THEME_MODES).toEqual(['light', 'dark', 'midnight', 'cream', 'auto']);
    for (const mode of THEME_MODES) {
      expect(THEME_LABELS[mode].title.length).toBeGreaterThan(0);
      expect(THEME_LABELS[mode].subtitle.length).toBeGreaterThan(0);
    }
  });

  it('validates theme modes safely', () => {
    expect(isThemeMode('light')).toBe(true);
    expect(isThemeMode('dark')).toBe(true);
    expect(isThemeMode('midnight')).toBe(true);
    expect(isThemeMode('auto')).toBe(true);
    expect(isThemeMode('cream')).toBe(true);
    expect(isThemeMode('neon')).toBe(false);
    expect(isThemeMode(null)).toBe(false);
    expect(isThemeMode(123)).toBe(false);
  });

  it('resolves auto mode using system scheme while preserving explicit themes', () => {
    expect(resolveThemeMode('auto', 'dark')).toBe('dark');
    expect(resolveThemeMode('auto', 'light')).toBe('light');
    expect(resolveThemeMode('auto', null)).toBe('light');
    expect(resolveThemeMode('auto', undefined)).toBe('light');
    expect(resolveThemeMode('midnight', 'light')).toBe('midnight');
    expect(resolveThemeMode('cream', 'dark')).toBe('cream');
    expect(resolveThemeMode('light', 'dark')).toBe('light');
    expect(resolveThemeMode('dark', 'light')).toBe('dark');
  });

  it('defines all semantic color keys on all resolved palettes', () => {
    const requiredKeys: (keyof ThemeColors)[] = [
      'bg',
      'card',
      'cardElevated',
      'ink',
      'mute',
      'line',
      'accent',
      'accentGradientStart',
      'accentGradientEnd',
      'accentTint',
      'sun',
      'ok',
      'bad',
      'onAccent',
      'tabBarBg',
      'veil',
      'statusBarStyle',
    ];

    const resolvedThemes: ResolvedTheme[] = ['light', 'dark', 'midnight', 'cream'];
    for (const themeName of resolvedThemes) {
      for (const key of requiredKeys) {
        expect(typeof palettes[themeName][key]).toBe('string');
        expect(palettes[themeName][key].length).toBeGreaterThan(0);
      }
    }
    expect(palettes.midnight.bg).toBe('#000000');
  });

  it('enforces minimum 44dp touch target spacing constant', () => {
    expect(spacing.minTouchTarget).toBeGreaterThanOrEqual(44);
    expect(spacing.screenPadding).toBe(20);
  });
});
