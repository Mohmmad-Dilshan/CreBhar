export { formatMaskedLast4, isForbiddenSecretKey, sanitizeLast4 } from './idMasking';
export {
  clearAllPrivateVaultFiles,
  deletePrivateVaultFile,
  importFileToPrivateVault,
} from './privateFiles';
export type { SavedPrivateFile } from './privateFiles';
export { useVaultScreenProtection } from './useVaultScreenProtection';
export {
  authenticateWithBiometrics,
  getBiometricCapabilities,
  getBiometricPreference,
  hasVaultPinConfigured,
  isValidPinFormat,
  setBiometricPreference,
  setupVaultPin,
  shouldAutoLock,
  VAULT_LOCK_TIMEOUT_MS,
  verifyVaultPin,
  wipeVaultSecurityKeys,
} from './vaultLock';
export type { BiometricCapabilities } from './vaultLock';
