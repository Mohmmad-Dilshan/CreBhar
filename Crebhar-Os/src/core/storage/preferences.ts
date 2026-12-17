import AsyncStorage from '@react-native-async-storage/async-storage';

import { isThemeMode } from '../theme/tokens';
import type { ThemeMode } from '../theme/types';

const THEME_STORAGE_KEY = 'crebhar.prefs.theme_mode';
const ALARM_ONBOARDING_KEY = 'crebhar.prefs.alarm_onboarding_seen';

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

export async function loadAlarmOnboardingSeen(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ALARM_ONBOARDING_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function saveAlarmOnboardingSeen(seen: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(ALARM_ONBOARDING_KEY, seen ? '1' : '0');
  } catch {
    // Non-fatal preference write failure.
  }
}
