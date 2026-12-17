import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export const VAULT_LOCK_TIMEOUT_MS = 60_000;

const PIN_HASH_KEY = 'crebhar.vault.pin_hash_v1';
const PIN_SALT_KEY = 'crebhar.vault.pin_salt_v1';
const BIOMETRIC_PREF_KEY = 'crebhar.vault.biometric_enabled_v1';

export interface BiometricCapabilities {
  available: boolean;
  enrolled: boolean;
}

export function shouldAutoLock(
  backgroundedAtMs: number | null,
  nowMs: number = Date.now(),
  timeoutMs: number = VAULT_LOCK_TIMEOUT_MS
): boolean {
  if (backgroundedAtMs === null) return false;
  return nowMs - backgroundedAtMs >= timeoutMs;
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4,6}$/.test(pin.trim());
}

async function computeSaltedPinHash(pin: string, saltHex: string): Promise<string> {
  // Multiple rounds of SHA-256 stretching over salt + pin for offline PIN storage
  let current = `${saltHex}:${pin.trim()}:crebhar-vault`;
  for (let i = 0; i < 128; i += 1) {
    current = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, current);
  }
  return current;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hasVaultPinConfigured(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const hash = await SecureStore.getItemAsync(PIN_HASH_KEY);
    return Boolean(hash);
  } catch {
    return false;
  }
}

export async function setupVaultPin(pin: string): Promise<boolean> {
  if (!isValidPinFormat(pin)) {
    throw new Error('PIN 4 se 6 digits ka number hona chahiye');
  }
  if (Platform.OS === 'web') return false;

  const saltBytes = await Crypto.getRandomBytesAsync(16);
  const saltHex = bytesToHex(saltBytes);
  const hash = await computeSaltedPinHash(pin, saltHex);

  await SecureStore.setItemAsync(PIN_SALT_KEY, saltHex);
  await SecureStore.setItemAsync(PIN_HASH_KEY, hash);
  return true;
}

export async function verifyVaultPin(pin: string): Promise<boolean> {
  if (!isValidPinFormat(pin) || Platform.OS === 'web') return false;
  try {
    const [saltHex, savedHash] = await Promise.all([
      SecureStore.getItemAsync(PIN_SALT_KEY),
      SecureStore.getItemAsync(PIN_HASH_KEY),
    ]);
    if (!saltHex || !savedHash) return false;
    const candidate = await computeSaltedPinHash(pin, saltHex);
    return candidate === savedHash;
  } catch {
    return false;
  }
}

export async function getBiometricPreference(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const val = await SecureStore.getItemAsync(BIOMETRIC_PREF_KEY);
    return val !== '0';
  } catch {
    return true;
  }
}

export async function setBiometricPreference(enabled: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await SecureStore.setItemAsync(BIOMETRIC_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // Non-fatal
  }
}

export async function getBiometricCapabilities(): Promise<BiometricCapabilities> {
  if (Platform.OS === 'web') {
    return { available: false, enrolled: false };
  }
  try {
    const [available, enrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    return { available, enrolled };
  } catch {
    return { available: false, enrolled: false };
  }
}

export async function authenticateWithBiometrics(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const caps = await getBiometricCapabilities();
    if (!caps.available || !caps.enrolled) return false;
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Crebhar Vault unlock karo',
      cancelLabel: 'PIN use karo',
      disableDeviceFallback: false,
    });
    return result.success;
  } catch {
    return false;
  }
}

export async function wipeVaultSecurityKeys(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Promise.allSettled([
    SecureStore.deleteItemAsync(PIN_HASH_KEY),
    SecureStore.deleteItemAsync(PIN_SALT_KEY),
    SecureStore.deleteItemAsync(BIOMETRIC_PREF_KEY),
  ]);
}
