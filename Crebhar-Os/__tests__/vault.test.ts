import { classifyExpiryStatus, filterDocumentsByQuery } from '../src/core/search';
import { buildQuickShareText } from '../src/features/profile/repository';
import * as vaultLock from '../src/core/security/vaultLock';
import * as vaultRepo from '../src/features/vault/repository';
import { useVaultStore } from '../src/features/vault';

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  randomUUID: jest.fn(() => 'uuid-test-1'),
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

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { HIGH: 6, MAX: 7 },
  AndroidNotificationPriority: { HIGH: 'high', MAX: 'max' },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  AndroidAudioUsage: { ALARM: 4 },
  AndroidAudioContentType: { SONIFICATION: 4 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  setNotificationCategoryAsync: jest.fn(async () => ({ identifier: 'cat', actions: [] })),
  scheduleNotificationAsync: jest.fn(async () => 'exp-notif-1'),
}));

describe('Vault search & 60/30/7 expiry classification', () => {
  const ref = new Date(2026, 11, 17, 12, 0);

  it('classifies expired, 7d, 30d, 60d, and ok documents', () => {
    expect(classifyExpiryStatus('2026-12-10', ref).bucket).toBe('expired');
    expect(classifyExpiryStatus('2026-12-20', ref)).toMatchObject({
      bucket: '7d',
      daysLeft: 3,
      isUrgent: true,
    });
    expect(classifyExpiryStatus('2027-01-10', ref).bucket).toBe('30d');
    expect(classifyExpiryStatus('2027-02-05', ref).bucket).toBe('60d');
    expect(classifyExpiryStatus('2028-06-01', ref)).toMatchObject({
      bucket: 'ok',
      isUrgent: false,
    });
    expect(classifyExpiryStatus(null, ref).bucket).toBe('none');
  });

  it('filters documents across title, tags, issuer, and folder name', () => {
    const folders = new Map<number, string>([
      [1, 'Education'],
      [2, 'Identity'],
    ]);
    const docs = [
      {
        id: 1,
        folderId: 1,
        title: '12th Marksheet',
        docType: 'Marksheet',
        issuer: 'CBSE',
        tags: 'school board',
        notes: null,
        expiryDate: null,
      },
      {
        id: 2,
        folderId: 2,
        title: 'Driving Licence',
        docType: 'ID',
        issuer: 'RTO',
        tags: 'vehicle license',
        notes: 'MCWG',
        expiryDate: '2027-01-15',
      },
    ];

    expect(filterDocumentsByQuery(docs, folders, 'cbse 12th').map((d) => d.id)).toEqual([1]);
    expect(filterDocumentsByQuery(docs, folders, 'identity rto').map((d) => d.id)).toEqual([2]);
    expect(filterDocumentsByQuery(docs, folders, '').length).toBe(2);
  });
});

describe('Profile quick share & Vault lock/page reorder', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    useVaultStore.setState({
      folders: [],
      documents: [],
      files: [],
      education: [],
      hydrated: false,
      loading: false,
      error: null,
      lockChecked: false,
      pinConfigured: false,
      unlocked: false,
      biometricAvailable: false,
      biometricEnabled: true,
      backgroundedAtMs: null,
    });
  });

  it('builds a clean Quick Share snippet with custom fields', () => {
    const text = buildQuickShareText(
      {
        id: 1,
        name: 'Aarav Sharma',
        dob: '2002-05-10',
        phone: '+91 90000 00000',
        email: 'aarav@example.com',
        addressPerm: 'Jaipur, Rajasthan',
        addressCurr: null,
        bloodGroup: 'O+',
        emergencyName: 'Rohan',
        emergencyPhone: '+91 91111 11111',
        githubUrl: null,
        linkedinUrl: null,
        portfolioUrl: null,
        photoPath: null,
        updatedAt: '2026-12-17T00:00:00.000Z',
      },
      [{ id: 1, key: 'Language', value: 'Hindi, English', category: 'General', sortOrder: 0 }]
    );

    expect(text).toContain('Naam: Aarav Sharma');
    expect(text).toContain('Address: Jaipur, Rajasthan');
    expect(text).toContain('Language: Hindi, English');
  });

  it('unlocks with PIN, auto-locks after 1 min background, and reorders multi-page docs', async () => {
    jest.spyOn(vaultLock, 'setupVaultPin').mockResolvedValueOnce(true);
    jest.spyOn(vaultRepo, 'seedDefaultFoldersIfEmpty').mockResolvedValueOnce([]);
    jest.spyOn(vaultRepo, 'listVaultDocuments').mockResolvedValueOnce([]);
    jest.spyOn(vaultRepo, 'listAllDocFiles').mockResolvedValueOnce([]);
    jest.spyOn(vaultRepo, 'listEducationEntries').mockResolvedValueOnce([]);

    const ok = await useVaultStore.getState().configurePinAndUnlock('2580');
    expect(ok).toBe(true);
    expect(useVaultStore.getState().unlocked).toBe(true);

    // Simulate background 65 seconds ago -> checkAutoLockOnActive locks vault
    useVaultStore.setState({ backgroundedAtMs: Date.now() - 65_000 });
    useVaultStore.getState().checkAutoLockOnActive();
    expect(useVaultStore.getState().unlocked).toBe(false);

    // Reorder multi-page document files
    useVaultStore.setState({
      unlocked: true,
      files: [
        {
          id: 10,
          documentId: 5,
          path: 'file:///p1.jpg',
          mime: 'image/jpeg',
          pageNo: 1,
          sizeBytes: 100,
        },
        {
          id: 11,
          documentId: 5,
          path: 'file:///p2.jpg',
          mime: 'image/jpeg',
          pageNo: 2,
          sizeBytes: 120,
        },
      ],
    });
    const orderSpy = jest.spyOn(vaultRepo, 'persistPageOrder').mockResolvedValueOnce(undefined);

    await useVaultStore.getState().moveDocumentPage(5, 11, 'up');
    const sorted = useVaultStore
      .getState()
      .files.filter((f) => f.documentId === 5)
      .sort((a, b) => a.pageNo - b.pageNo);

    expect(sorted.map((f) => f.id)).toEqual([11, 10]);
    expect(orderSpy).toHaveBeenCalledWith([11, 10]);
  });
});
