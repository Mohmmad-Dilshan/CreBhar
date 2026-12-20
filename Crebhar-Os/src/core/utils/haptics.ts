import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Global touch feedback gate.
 * Strictly OFF by default (no unwanted vibration on taps/tabs).
 * Users can opt in via Settings if desired.
 */
let hapticsEnabled = false;

export function setHapticsEnabledRuntime(enabled: boolean): void {
  hapticsEnabled = enabled;
}

export function isHapticsEnabledRuntime(): boolean {
  return hapticsEnabled;
}

export async function triggerLightHaptic(): Promise<void> {
  if (!hapticsEnabled || Platform.OS === 'web') return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Ignore on devices without haptic hardware
  }
}

export async function triggerSelectionHaptic(): Promise<void> {
  if (!hapticsEnabled || Platform.OS === 'web') return;
  try {
    await Haptics.selectionAsync();
  } catch {
    // Ignore on devices without haptic hardware
  }
}
