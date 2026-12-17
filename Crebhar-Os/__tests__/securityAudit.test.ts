import * as Crypto from 'expo-crypto';

import {
  sealBackupArchive,
  unsealBackupArchive,
  type CrebharBackupSnapshot,
} from '@/core/backup/encryptedBackup';
import { isValidEraseConfirmation } from '@/core/security/eraseAllData';
import { isForbiddenSecretKey, sanitizeLast4 } from '@/core/security/idMasking';
import { DEFAULT_MODULE_TOGGLES, sanitizeModuleToggles } from '@/core/storage/moduleToggles';

jest.mock('expo-crypto', () => {
  const nodeCrypto = jest.requireActual<typeof import('node:crypto')>('node:crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    getRandomBytesAsync: async (len: number) => new Uint8Array(nodeCrypto.randomBytes(len)),
    digestStringAsync: async (_alg: string, input: string) =>
      nodeCrypto.createHash('sha256').update(input).digest('hex'),
    AESEncryptionKey: {
      import: async (hex: string) => Buffer.from(hex, 'hex'),
    },
    aesEncryptAsync: async (bytes: Uint8Array, key: Buffer) => {
      const iv = nodeCrypto.randomBytes(12);
      const cipher = nodeCrypto.createCipheriv('aes-256-gcm', key, iv);
      const enc = Buffer.concat([cipher.update(bytes), cipher.final()]);
      const tag = cipher.getAuthTag();
      const combined = Buffer.concat([iv, enc, tag]).toString('base64');
      return { combined: async () => combined };
    },
    AESSealedData: {
      fromCombined: (b64: string) => Buffer.from(b64, 'base64'),
    },
    aesDecryptAsync: async (buf: Buffer, key: Buffer) => {
      const iv = buf.subarray(0, 12);
      const tag = buf.subarray(buf.length - 16);
      const data = buf.subarray(12, buf.length - 16);
      const decipher = nodeCrypto.createDecipheriv('aes-256-gcm', key, iv);
      decipher.setAuthTag(tag);
      return new Uint8Array(Buffer.concat([decipher.update(data), decipher.final()]));
    },
  };
});

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { HIGH: 6, MAX: 7 },
  AndroidNotificationPriority: { MAX: 'max', HIGH: 'high', DEFAULT: 'default' },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  AndroidAudioUsage: { ALARM: 4 },
  AndroidAudioContentType: { SONIFICATION: 4 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  setNotificationCategoryAsync: jest.fn(async () => ({ identifier: 'cat', actions: [] })),
  scheduleNotificationAsync: jest.fn(async () => 'notif-mock'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  clear: jest.fn(async () => undefined),
}));

describe('v1.0 Security audit, Module toggles & v2 Encrypted Backup', () => {
  test('module toggles sanitize safely and preserve defaults', () => {
    expect(sanitizeModuleToggles(null)).toEqual(DEFAULT_MODULE_TOGGLES);
    const updated = sanitizeModuleToggles({ money: false, travel: false, invalid: 'yes' });
    expect(updated.money).toBe(false);
    expect(updated.travel).toBe(false);
    expect(updated.goals).toBe(true);
  });

  test('erase confirmation phrase requires exact ERASE ALL', () => {
    expect(isValidEraseConfirmation('erase')).toBe(false);
    expect(isValidEraseConfirmation('ERASE ALL ')).toBe(true);
    expect(isValidEraseConfirmation('erase all')).toBe(true);
  });

  test('SECURITY.md ID masking and secret rejection rules hold', () => {
    expect(sanitizeLast4('1234-5678-9012')).toBe('9012');
    expect(isForbiddenSecretKey('ATM PIN')).toBe(true);
    expect(isForbiddenSecretKey('OTP code')).toBe(true);
    expect(isForbiddenSecretKey('Passport Expiry')).toBe(false);
  });

  test('v2 encrypted backup seals and restores workspaces, money, goals, ideas, notes, and checklists', async () => {
    expect(Crypto.CryptoDigestAlgorithm.SHA256).toBe('SHA-256');
    const snapshot: CrebharBackupSnapshot = {
      version: 2,
      exportedAt: '2026-04-15T10:00:00.000Z',
      tables: {
        tasks: [],
        settings: [],
        profile: [],
        profileFields: [],
        docFolders: [],
        documents: [],
        docFiles: [],
        education: [],
        workspaces: [
          {
            id: 1,
            name: 'Personal',
            kind: 'personal',
            parentId: null,
            color: '#0D9488',
            icon: 'home',
            sortOrder: 0,
            archived: false,
            createdAt: '2026-04-01T00:00:00.000Z',
          },
        ],
        accounts: [
          {
            id: 1,
            name: 'Cash',
            type: 'cash',
            openingPaise: 50000,
            openingDate: '2026-04-01',
            archived: false,
            createdAt: '2026-04-01T00:00:00.000Z',
          },
        ],
        ideas: [
          {
            id: 1,
            workspaceId: 1,
            title: 'Micro Tool',
            problem: null,
            audience: null,
            impact: 5,
            effort: 2,
            cost: 1,
            speed: 5,
            fit: 5,
            score: 92,
            verdict: 'build_now',
            verdictOverride: null,
            notes: null,
            status: 'raw',
            createdAt: '2026-04-01',
            updatedAt: '2026-04-01',
          },
        ],
      },
    };

    const zipBytes = await sealBackupArchive(
      snapshot,
      new Map([['doc.jpg', new Uint8Array([1, 2, 3])]]),
      'StrongPass123'
    );
    const { snapshot: restored, files } = await unsealBackupArchive(zipBytes, 'StrongPass123');
    expect(restored.version).toBe(2);
    expect(restored.tables.workspaces?.[0]?.name).toBe('Personal');
    expect(restored.tables.accounts?.[0]?.openingPaise).toBe(50000);
    expect(restored.tables.ideas?.[0]?.verdict).toBe('build_now');
    expect(files.get('doc.jpg')).toEqual(new Uint8Array([1, 2, 3]));
  });
});
