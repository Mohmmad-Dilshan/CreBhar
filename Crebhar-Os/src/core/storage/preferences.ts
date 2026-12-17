import AsyncStorage from '@react-native-async-storage/async-storage';

import { isThemeMode } from '../theme/tokens';
import type { ThemeMode } from '../theme/types';

const THEME_STORAGE_KEY = 'crebhar.prefs.theme_mode';

/**
 * Reads saved non-sensitive theme preference. Defaults safely to 'light' on first run
 * or if stored value is corrupted.
 */
export async function loadThemeMode(): Promise<ThemeMode> {
  try {
    const raw = await AsyncStorage.getItem(THEME_STORAGE_KEY);
    return isThemeMode(raw) ? raw : 'light';
  } catch {
    return 'light';
  }
}

export async function saveThemeMode(mode: ThemeMode): Promise<void> {
  try {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Non-fatal preference write failure; in-memory state remains responsive.
  }
}
