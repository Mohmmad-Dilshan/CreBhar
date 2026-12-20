import AsyncStorage from '@react-native-async-storage/async-storage';

import { isThemeMode } from '../theme/tokens';
import type { ThemeMode } from '../theme/types';

const THEME_STORAGE_KEY = 'crebhar.prefs.theme_mode';
const ALARM_ONBOARDING_KEY = 'crebhar.prefs.alarm_onboarding_seen';
const LAST_BACKUP_AT_KEY = 'crebhar.prefs.last_backup_at';
const HAPTICS_ENABLED_KEY = 'crebhar.prefs.haptics_enabled';
const ALARM_VIBRATION_KEY = 'crebhar.prefs.alarm_vibration_enabled';
const ALARM_SOUND_MODE_KEY = 'crebhar.prefs.alarm_sound_mode';

export type AlarmSoundMode = 'alarm' | 'gentle' | 'silent';

export function isAlarmSoundMode(value: unknown): value is AlarmSoundMode {
  return value === 'alarm' || value === 'gentle' || value === 'silent';
}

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

export async function loadLastBackupAt(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(LAST_BACKUP_AT_KEY);
  } catch {
    return null;
  }
}

export async function saveLastBackupAt(iso: string): Promise<void> {
  try {
    await AsyncStorage.setItem(LAST_BACKUP_AT_KEY, iso);
  } catch {
    // Non-fatal preference write failure.
  }
}

/**
 * Touch vibration preference — strictly OFF by default per user feedback.
 */
export async function loadHapticsEnabled(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(HAPTICS_ENABLED_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function saveHapticsEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(HAPTICS_ENABLED_KEY, enabled ? '1' : '0');
  } catch {
    // Non-fatal preference write failure.
  }
}

/**
 * Alarm vibration preference — OFF by default (sound-only alarm unless user opts in).
 */
export async function loadAlarmVibrationEnabled(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ALARM_VIBRATION_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function saveAlarmVibrationEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(ALARM_VIBRATION_KEY, enabled ? '1' : '0');
  } catch {
    // Non-fatal preference write failure.
  }
}

export async function loadAlarmSoundMode(): Promise<AlarmSoundMode> {
  try {
    const raw = await AsyncStorage.getItem(ALARM_SOUND_MODE_KEY);
    return isAlarmSoundMode(raw) ? raw : 'alarm';
  } catch {
    return 'alarm';
  }
}

export async function saveAlarmSoundMode(mode: AlarmSoundMode): Promise<void> {
  try {
    await AsyncStorage.setItem(ALARM_SOUND_MODE_KEY, mode);
  } catch {
    // Non-fatal preference write failure.
  }
}
