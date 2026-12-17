import {
  BACKUP_FORMAT_ID,
  isBackupOverdue,
  rowsToCsv,
  sealBackupArchive,
  unsealBackupArchive,
  validateBackupPassword,
  type CrebharBackupSnapshot,
} from '../src/core/backup';
import {
  buildEducationBundleA4Html,
  buildIdFrontBackA4Html,
  buildPassportPhotoSheetA4Html,
  buildProfileCardA4Html,
  buildSingleOrBundleA4Html,
} from '../src/features/vault';

// Use real Node AES-256-GCM + SHA-256 behind expo-crypto API to verify genuine roundtrip & wrong-password rejection
jest.mock('expo-crypto', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const nodeCrypto = require('node:crypto') as typeof import('node:crypto');
  class MockKey {
    buf: Buffer;
    constructor(buf: Buffer) {
      this.buf = buf;
    }
    static async import(val: string | Uint8Array, encoding?: 'hex' | 'base64') {
      const buf =
        typeof val === 'string'
          ? Buffer.from(val, encoding === 'base64' ? 'base64' : 'hex')
          : Buffer.from(val);
      return new MockKey(buf);
    }
  }
  class MockSealedData {
    bytes: Buffer;
    constructor(bytes: Buffer) {
      this.bytes = bytes;
    }
    static fromCombined(b64: string | Uint8Array) {
      const buf = typeof b64 === 'string' ? Buffer.from(b64, 'base64') : Buffer.from(b64);
      return new MockSealedData(buf);
    }
    async combined(enc?: 'base64' | 'bytes') {
      return enc === 'base64' ? this.bytes.toString('base64') : new Uint8Array(this.bytes);
    }
  }
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    AESEncryptionKey: MockKey,
    AESSealedData: MockSealedData,
    getRandomBytesAsync: async (n: number) => new Uint8Array(nodeCrypto.randomBytes(n)),
    digestStringAsync: async (_alg: string, input: string) =>
      nodeCrypto.createHash('sha256').update(input).digest('hex'),
    aesEncryptAsync: async (plaintext: string | Uint8Array, key: MockKey) => {
      const iv = nodeCrypto.randomBytes(12);
      const cipher = nodeCrypto.createCipheriv('aes-256-gcm', key.buf, iv);
      const raw =
        typeof plaintext === 'string' ? Buffer.from(plaintext, 'base64') : Buffer.from(plaintext);
      const ct = Buffer.concat([cipher.update(raw), cipher.final()]);
      const tag = cipher.getAuthTag();
      return new MockSealedData(Buffer.concat([iv, ct, tag]));
    },
    aesDecryptAsync: async (sealed: MockSealedData, key: MockKey) => {
      const iv = sealed.bytes.subarray(0, 12);
      const tag = sealed.bytes.subarray(sealed.bytes.length - 16);
      const ct = sealed.bytes.subarray(12, sealed.bytes.length - 16);
      const decipher = nodeCrypto.createDecipheriv('aes-256-gcm', key.buf, iv);
      decipher.setAuthTag(tag);
      return new Uint8Array(Buffer.concat([decipher.update(ct), decipher.final()]));
    },
  };
});

jest.mock('expo-print', () => ({
  printAsync: jest.fn(async () => undefined),
  printToFileAsync: jest.fn(async () => ({ uri: 'file:///tmp/out.pdf', numberOfPages: 1 })),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { HIGH: 6, MAX: 7 },
  AndroidNotificationPriority: { DEFAULT: 'default', HIGH: 'high', MAX: 'max' },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  AndroidAudioUsage: { ALARM: 4 },
  AndroidAudioContentType: { SONIFICATION: 4 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  setNotificationCategoryAsync: jest.fn(async () => ({ identifier: 'cat', actions: [] })),
  scheduleNotificationAsync: jest.fn(async () => 'backup-rem-1'),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

describe('A4 print & PDF HTML generators', () => {
  it('generates front+back A4 ID layout with escaped watermark', () => {
    const html = buildIdFrontBackA4Html({
      title: 'Aadhaar <Sample>',
      frontDataUrl: 'data:image/jpeg;base64,AAA',
      backDataUrl: 'data:image/jpeg;base64,BBB',
      watermarkPurpose: 'Bank KYC',
      dateStr: '2026-12-17',
    });

    expect(html).toContain('@page { size: A4 portrait;');
    expect(html).toContain('Aadhaar &lt;Sample&gt;');
    expect(html).toContain('For Bank KYC only · 2026-12-17');
    expect(html).toContain('data:image/jpeg;base64,AAA');
    expect(html).toContain('data:image/jpeg;base64,BBB');
  });

  it('generates passport photo grids for 4, 6, and 8 photos', () => {
    for (const count of [4, 6, 8] as const) {
      const html = buildPassportPhotoSheetA4Html({
        photoDataUrl: 'data:image/jpeg;base64,PHOTO',
        count,
        watermarkPurpose: null,
      });
      const cellMatches = html.match(/class="photo-cell"/g) ?? [];
      expect(cellMatches).toHaveLength(count);
    }
  });

  it('generates single/bundle, education bundle, and profile card A4 HTML', () => {
    const bundle = buildSingleOrBundleA4Html({
      title: 'Certificates',
      images: [
        { title: 'Page A', dataUrl: 'data:image/png;base64,111' },
        { title: 'Page B', dataUrl: 'data:image/png;base64,222' },
      ],
    });
    expect(bundle).toContain('Page 1 of 2');
    expect(bundle).toContain('Page 2 of 2');

    const eduHtml = buildEducationBundleA4Html({
      ownerName: 'Aarav',
      education: [
        {
          id: 1,
          level: '12th',
          institute: 'Public School',
          boardUniv: 'CBSE',
          year: '2023',
          score: '91',
          scoreType: '%',
          documentId: 1,
          sortOrder: 2,
        },
      ],
      images: [{ title: '12th Marksheet', dataUrl: 'data:image/jpeg;base64,333' }],
    });
    expect(eduHtml).toContain('Public School');
    expect(eduHtml).toContain('91 %');

    const profileHtml = buildProfileCardA4Html({
      profile: {
        id: 1,
        name: 'Aarav Sharma',
        dob: '2002-05-10',
        phone: '+91 90000 00000',
        email: 'aarav@example.com',
        addressPerm: 'Jaipur',
        addressCurr: null,
        bloodGroup: 'O+',
        emergencyName: 'Rohan',
        emergencyPhone: '9111111111',
        githubUrl: null,
        linkedinUrl: null,
        portfolioUrl: null,
        photoPath: null,
        updatedAt: '2026-12-17T00:00:00.000Z',
      },
      fields: [{ id: 1, key: 'Language', value: 'Hindi', category: 'General', sortOrder: 0 }],
      education: [],
    });
    expect(profileHtml).toContain('Aarav Sharma');
    expect(profileHtml).toContain('Hindi');
  });
});

describe('CSV export, 30-day reminder, and AES-GCM encrypted ZIP backup roundtrip', () => {
  it('escapes RFC-4180 CSV cells safely', () => {
    const csv = rowsToCsv(
      ['title', 'notes'],
      [
        ['Buy "milk", bread', 'Line1\nLine2'],
        ['Simple', null],
      ]
    );
    expect(csv).toBe('title,notes\r\n"Buy ""milk"", bread","Line1\nLine2"\r\nSimple,');
  });

  it('tracks 30-day backup overdue threshold and password policy', () => {
    const now = Date.UTC(2026, 11, 17, 12, 0, 0);
    expect(isBackupOverdue(null, now)).toBe(true);
    expect(isBackupOverdue(new Date(now - 29 * 86400_000).toISOString(), now)).toBe(false);
    expect(isBackupOverdue(new Date(now - 30 * 86400_000).toISOString(), now)).toBe(true);

    expect(() => validateBackupPassword('12345')).toThrow();
    expect(validateBackupPassword('  strongPass!  ')).toBe('strongPass!');
  });

  it('seals and unseals encrypted ZIP backup identically and rejects wrong passwords', async () => {
    const sampleSnapshot: CrebharBackupSnapshot = {
      version: 1,
      exportedAt: '2026-12-17T12:00:00.000Z',
      tables: {
        tasks: [
          {
            id: 1,
            title: 'Backup verify',
            notes: 'Test note',
            dueAt: '2026-12-18T09:00:00',
            block: 'morning',
            priority: 2,
            repeatRule: 'daily',
            alarmOn: true,
            notifId: null,
            workspaceId: null,
            categoryId: null,
            projectId: null,
            tripId: null,
            subjectId: null,
            goalId: null,
            module: null,
            doneAt: null,
            createdAt: '2026-12-17T08:00:00.000Z',
            updatedAt: '2026-12-17T08:00:00.000Z',
          },
        ],
        settings: [{ key: 'theme', value: 'cream', updatedAt: '2026-12-17T08:00:00.000Z' }],
        profile: [],
        profileFields: [],
        docFolders: [
          {
            id: 1,
            name: 'Identity',
            icon: 'id-card',
            parentId: null,
            sortOrder: 1,
            isDefault: true,
          },
        ],
        documents: [
          {
            id: 5,
            folderId: 1,
            title: 'PAN Card',
            docType: 'Identity',
            issuer: 'ITD',
            issueDate: null,
            expiryDate: null,
            numberLast4: '234F',
            tags: 'pan',
            notes: null,
            createdAt: '2026-12-17T08:00:00.000Z',
            updatedAt: '2026-12-17T08:00:00.000Z',
          },
        ],
        docFiles: [
          {
            id: 1,
            documentId: 5,
            path: 'pan-front.jpg',
            mime: 'image/jpeg',
            pageNo: 1,
            sizeBytes: 4,
          },
        ],
        education: [],
      },
    };

    const rawFileBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const fileMap = new Map<string, Uint8Array>([['pan-front.jpg', rawFileBytes]]);

    const zipBytes = await sealBackupArchive(sampleSnapshot, fileMap, 'Crebhar@2026');
    expect(zipBytes.byteLength).toBeGreaterThan(100);
    expect(BACKUP_FORMAT_ID).toBe('crebhar-backup-v1');

    // Wrong password must fail GCM authentication
    await expect(unsealBackupArchive(zipBytes, 'WrongPass99')).rejects.toThrow(/Galat password/);

    // Correct password restores exact snapshot + binary files
    const restored = await unsealBackupArchive(zipBytes, 'Crebhar@2026');
    expect(restored.snapshot.tables.tasks[0]?.title).toBe('Backup verify');
    expect(restored.snapshot.tables.documents[0]?.numberLast4).toBe('234F');
    expect(Array.from(restored.files.get('pan-front.jpg') ?? [])).toEqual([0xff, 0xd8, 0xff, 0xe0]);
  });
});
