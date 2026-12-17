import { usePreventScreenCapture } from 'expo-screen-capture';
import { Platform } from 'react-native';

/**
 * Enables Android FLAG_SECURE (blocks screenshots, screen recording, and recent-apps preview)
 * while sensitive Vault screens are mounted.
 */
export function useVaultScreenProtection(): void {
  usePreventScreenCapture(Platform.OS === 'web' ? undefined : 'crebhar-vault-secure');
}
