import {
  formatMaskedLast4,
  isForbiddenSecretKey,
  isValidPinFormat,
  sanitizeLast4,
  shouldAutoLock,
  VAULT_LOCK_TIMEOUT_MS,
} from '../src/core/security';

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: jest.fn(async (_alg: string, v: string) => `hash:${v}`),
  getRandomBytesAsync: jest.fn(async () => new Uint8Array([1, 2, 3, 4])),
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn(async () => true),
  isEnrolledAsync: jest.fn(async () => true),
  authenticateAsync: jest.fn(async () => ({ success: true })),
}));

jest.mock('expo-screen-capture', () => ({
  usePreventScreenCapture: jest.fn(),
}));

describe('SECURITY.md ID masking and secret blocking', () => {
  it('masks full Aadhaar/PAN numbers down to strictly last 4 characters', () => {
    expect(sanitizeLast4('1234 5678 9012')).toBe('9012');
    expect(sanitizeLast4('ABCDE1234F')).toBe('234F');
    expect(sanitizeLast4('  42 ')).toBe('42');
    expect(sanitizeLast4('---')).toBeNull();
    expect(sanitizeLast4(null)).toBeNull();
    expect(formatMaskedLast4('9012')).toBe('•••• 9012');
  });

  it('rejects forbidden credential field keys', () => {
    expect(isForbiddenSecretKey('Bank Password')).toBe(true);
    expect(isForbiddenSecretKey('UPI PIN')).toBe(true);
    expect(isForbiddenSecretKey('Card CVV')).toBe(true);
    expect(isForbiddenSecretKey('Debit Card Number')).toBe(true);
    expect(isForbiddenSecretKey('OTP')).toBe(true);
    expect(isForbiddenSecretKey('Net banking')).toBe(true);

    expect(isForbiddenSecretKey('UAN Number')).toBe(false);
    expect(isForbiddenSecretKey('Blood Donor')).toBe(false);
  });

  it('validates PIN format and 1-minute auto-lock timeout', () => {
    expect(isValidPinFormat('123')).toBe(false);
    expect(isValidPinFormat('1234')).toBe(true);
    expect(isValidPinFormat('123456')).toBe(true);
    expect(isValidPinFormat('12ab')).toBe(false);

    expect(shouldAutoLock(null, 100_000)).toBe(false);
    expect(shouldAutoLock(10_000, 10_000 + VAULT_LOCK_TIMEOUT_MS - 1)).toBe(false);
    expect(shouldAutoLock(10_000, 10_000 + VAULT_LOCK_TIMEOUT_MS)).toBe(true);
  });
});
