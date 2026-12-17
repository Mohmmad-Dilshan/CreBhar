import AsyncStorage from '@react-native-async-storage/async-storage';

import { loadThemeMode, saveThemeMode } from '../src/core/storage/preferences';

jest.mock('@react-native-async-storage/async-storage', () => {
  let store: Record<string, string> = {};
  return {
    getItem: jest.fn(async (key: string) => store[key] ?? null),
    setItem: jest.fn(async (key: string, val: string) => {
      store[key] = val;
    }),
    clear: jest.fn(async () => {
      store = {};
    }),
  };
});

describe('theme preference persistence', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('defaults to light when nothing is stored', async () => {
    expect(await loadThemeMode()).toBe('light');
  });

  it('saves and restores cream, dark, auto, and light choices', async () => {
    for (const mode of ['cream', 'dark', 'auto', 'light'] as const) {
      await saveThemeMode(mode);
      expect(await loadThemeMode()).toBe(mode);
    }
  });

  it('falls back to light when stored value is corrupted', async () => {
    await AsyncStorage.setItem('crebhar.prefs.theme_mode', 'unknown_theme');
    expect(await loadThemeMode()).toBe('light');
  });
});
