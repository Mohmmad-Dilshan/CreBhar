import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import JSZip from 'jszip';
import { Platform } from 'react-native';

import {
  accounts,
  bills,
  budgets,
  categories,
  checklistItems,
  checklists,
  docFiles,
  docFolders,
  documents,
  education,
  getDb,
  goals,
  ideas,
  importantDays,
  loans,
  milestones,
  monthlyReviews,
  notes,
  profile,
  profileFields,
  settings,
  tasks,
  transactions,
  workspaces,
  type AccountRowRecord,
  type BillRowRecord,
  type BudgetRowRecord,
  type CategoryRowRecord,
  type ChecklistItemRowRecord,
  type ChecklistRowRecord,
  type CrebharDatabase,
  type DocFileRowRecord,
  type DocFolderRowRecord,
  type DocumentRowRecord,
  type EducationRowRecord,
  type GoalRowRecord,
  type IdeaRowRecord,
  type ImportantDayRowRecord,
  type LoanRowRecord,
  type MilestoneRowRecord,
  type MonthlyReviewRowRecord,
  type NoteRowRecord,
  type ProfileFieldRowRecord,
  type ProfileRowRecord,
  type TaskRowRecord,
  type TransactionRowRecord,
  type WorkspaceRowRecord,
} from '@/core/db';
import { schedule30DayBackupReminder } from '@/core/notifications';
import { clearAllPrivateVaultFiles } from '@/core/security';
import { saveLastBackupAt } from '@/core/storage/preferences';
import { formatLocalDateKey } from '@/core/utils/date';
import { shareLocalFile } from '@/core/utils/printPdf';
import { rowsToCsv } from './csvExport';

export const BACKUP_FORMAT_ID = 'crebhar-backup-v1';
export const BACKUP_REMINDER_DAYS = 30;

export interface CrebharBackupSnapshot {
  version: 1 | 2;
  exportedAt: string;
  tables: {
    tasks: TaskRowRecord[];
    settings: { key: string; value: string; updatedAt: string }[];
    profile: ProfileRowRecord[];
    profileFields: ProfileFieldRowRecord[];
    docFolders: DocFolderRowRecord[];
    documents: DocumentRowRecord[];
    docFiles: DocFileRowRecord[];
    education: EducationRowRecord[];
    workspaces?: WorkspaceRowRecord[];
    accounts?: AccountRowRecord[];
    categories?: CategoryRowRecord[];
    transactions?: TransactionRowRecord[];
    budgets?: BudgetRowRecord[];
    bills?: BillRowRecord[];
    loans?: LoanRowRecord[];
    importantDays?: ImportantDayRowRecord[];
    monthlyReviews?: MonthlyReviewRowRecord[];
    goals?: GoalRowRecord[];
    milestones?: MilestoneRowRecord[];
    ideas?: IdeaRowRecord[];
    notes?: NoteRowRecord[];
    checklists?: ChecklistRowRecord[];
    checklistItems?: ChecklistItemRowRecord[];
  };
}

export interface BackupEnvelope {
  format: typeof BACKUP_FORMAT_ID;
  createdAt: string;
  saltHex: string;
  payloadBase64: string;
}

export function isBackupOverdue(
  lastBackupAtIso: string | null,
  nowMs: number = Date.now(),
  thresholdDays: number = BACKUP_REMINDER_DAYS
): boolean {
  if (!lastBackupAtIso) return true;
  const parsed = Date.parse(lastBackupAtIso);
  if (Number.isNaN(parsed)) return true;
  return nowMs - parsed >= thresholdDays * 24 * 60 * 60 * 1000;
}

export function validateBackupPassword(password: string): string {
  const trimmed = password.trim();
  if (trimmed.length < 6) {
    throw new Error('Backup password kam se kam 6 characters ka hona chahiye');
  }
  return trimmed;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function deriveBackupKeyHex(password: string, saltHex: string): Promise<string> {
  let current = `${saltHex}:${password}:crebhar-backup-v1`;
  for (let i = 0; i < 256; i += 1) {
    current = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, current);
  }
  return current.slice(0, 64);
}

function extractArchiveFileName(uri: string, fallbackIndex: number): string {
  const clean = uri.split('?')[0] ?? '';
  const base = clean.split('/').pop() ?? '';
  if (base && /^[a-zA-Z0-9._-]+$/.test(base)) {
    return base;
  }
  return `vault-file-${fallbackIndex}.bin`;
}

export async function collectBackupSnapshot(
  database?: CrebharDatabase
): Promise<CrebharBackupSnapshot> {
  const db = database ?? (await getDb());
  const [
    taskRows,
    settingRows,
    profileRows,
    fieldRows,
    folderRows,
    docRows,
    fileRows,
    eduRows,
    workspaceRows,
    accountRows,
    categoryRows,
    txRows,
    budgetRows,
    billRows,
    loanRows,
    impDayRows,
    reviewRows,
    goalRows,
    milestoneRows,
    ideaRows,
    noteRows,
    checklistRows,
    checklistItemRows,
  ] = await Promise.all([
    db.select().from(tasks),
    db.select().from(settings),
    db.select().from(profile),
    db.select().from(profileFields),
    db.select().from(docFolders),
    db.select().from(documents),
    db.select().from(docFiles),
    db.select().from(education),
    db.select().from(workspaces),
    db.select().from(accounts),
    db.select().from(categories),
    db.select().from(transactions),
    db.select().from(budgets),
    db.select().from(bills),
    db.select().from(loans),
    db.select().from(importantDays),
    db.select().from(monthlyReviews),
    db.select().from(goals),
    db.select().from(milestones),
    db.select().from(ideas),
    db.select().from(notes),
    db.select().from(checklists),
    db.select().from(checklistItems),
  ]);

  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    tables: {
      tasks: taskRows,
      settings: settingRows,
      profile: profileRows,
      profileFields: fieldRows,
      docFolders: folderRows,
      documents: docRows,
      docFiles: fileRows,
      education: eduRows,
      workspaces: workspaceRows,
      accounts: accountRows,
      categories: categoryRows,
      transactions: txRows,
      budgets: budgetRows,
      bills: billRows,
      loans: loanRows,
      importantDays: impDayRows,
      monthlyReviews: reviewRows,
      goals: goalRows,
      milestones: milestoneRows,
      ideas: ideaRows,
      notes: noteRows,
      checklists: checklistRows,
      checklistItems: checklistItemRows,
    },
  };
}

export async function sealBackupArchive(
  snapshot: CrebharBackupSnapshot,
  binaryFilesByName: ReadonlyMap<string, Uint8Array>,
  password: string
): Promise<Uint8Array> {
  const cleanPassword = validateBackupPassword(password);

  const innerZip = new JSZip();
  innerZip.file('data.json', JSON.stringify(snapshot));
  for (const [name, bytes] of binaryFilesByName.entries()) {
    innerZip.file(`files/${name}`, bytes);
  }
  const innerBytes = await innerZip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
  });

  const saltBytes = await Crypto.getRandomBytesAsync(16);
  const saltHex = bytesToHex(saltBytes);
  const keyHex = await deriveBackupKeyHex(cleanPassword, saltHex);
  const aesKey = await Crypto.AESEncryptionKey.import(keyHex, 'hex');
  const sealed = await Crypto.aesEncryptAsync(innerBytes, aesKey);
  const payloadBase64 = await sealed.combined('base64');

  const envelope: BackupEnvelope = {
    format: BACKUP_FORMAT_ID,
    createdAt: snapshot.exportedAt,
    saltHex,
    payloadBase64,
  };

  const outerZip = new JSZip();
  outerZip.file('crebhar-vault.enc', JSON.stringify(envelope));
  outerZip.file(
    'README.txt',
    'Crebhar Encrypted Backup (AES-256-GCM).\nRestore only inside Crebhar Settings -> Restore Backup with your password.'
  );
  return outerZip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

export async function unsealBackupArchive(
  zipBytes: Uint8Array,
  password: string
): Promise<{ snapshot: CrebharBackupSnapshot; files: Map<string, Uint8Array> }> {
  const cleanPassword = validateBackupPassword(password);

  let outerZip: JSZip;
  try {
    outerZip = await JSZip.loadAsync(zipBytes);
  } catch {
    throw new Error('Valid ZIP backup file nahi hai');
  }

  const encEntry = outerZip.file('crebhar-vault.enc');
  if (!encEntry) {
    throw new Error('Backup me crebhar-vault.enc file nahi mili');
  }

  const envelopeRaw = await encEntry.async('string');
  let envelope: BackupEnvelope;
  try {
    envelope = JSON.parse(envelopeRaw) as BackupEnvelope;
  } catch {
    throw new Error('Backup header corrupt hai');
  }

  if (envelope.format !== BACKUP_FORMAT_ID || !envelope.saltHex || !envelope.payloadBase64) {
    throw new Error('Unsupported backup format');
  }

  let innerBytes: Uint8Array;
  try {
    const keyHex = await deriveBackupKeyHex(cleanPassword, envelope.saltHex);
    const aesKey = await Crypto.AESEncryptionKey.import(keyHex, 'hex');
    const sealed = Crypto.AESSealedData.fromCombined(envelope.payloadBase64);
    innerBytes = await Crypto.aesDecryptAsync(sealed, aesKey, { output: 'bytes' });
  } catch {
    throw new Error('Galat password ya backup file damaged hai');
  }

  const innerZip = await JSZip.loadAsync(innerBytes);
  const dataEntry = innerZip.file('data.json');
  if (!dataEntry) {
    throw new Error('Backup data.json missing hai');
  }

  const snapshot = JSON.parse(await dataEntry.async('string')) as CrebharBackupSnapshot;
  const files = new Map<string, Uint8Array>();

  const fileEntries = innerZip.folder('files');
  if (fileEntries) {
    const names: string[] = [];
    fileEntries.forEach((relPath, zipObj) => {
      if (!zipObj.dir) names.push(relPath);
    });
    for (const relPath of names) {
      const obj = fileEntries.file(relPath);
      if (obj) {
        files.set(relPath, await obj.async('uint8array'));
      }
    }
  }

  return { snapshot, files };
}

export async function applySnapshotToDatabase(
  snapshot: CrebharBackupSnapshot,
  pathRemap: ReadonlyMap<string, string>,
  database?: CrebharDatabase
): Promise<void> {
  const db = database ?? (await getDb());
  const t = snapshot.tables;

  await db.transaction(async (tx) => {
    await tx.delete(checklistItems);
    await tx.delete(checklists);
    await tx.delete(notes);
    await tx.delete(ideas);
    await tx.delete(milestones);
    await tx.delete(goals);
    await tx.delete(monthlyReviews);
    await tx.delete(importantDays);
    await tx.delete(loans);
    await tx.delete(bills);
    await tx.delete(budgets);
    await tx.delete(transactions);
    await tx.delete(categories);
    await tx.delete(accounts);
    await tx.delete(workspaces);
    await tx.delete(education);
    await tx.delete(docFiles);
    await tx.delete(documents);
    await tx.delete(docFolders);
    await tx.delete(profileFields);
    await tx.delete(profile);
    await tx.delete(settings);
    await tx.delete(tasks);

    if (t.tasks.length > 0) {
      await tx.insert(tasks).values(
        t.tasks.map((tk) => ({
          ...tk,
          goalId: tk.goalId ?? null,
        }))
      );
    }
    if (t.settings.length > 0) await tx.insert(settings).values(t.settings);
    if (t.profile.length > 0) {
      const mappedProfiles = t.profile.map((p) => ({
        ...p,
        photoPath: p.photoPath ? (pathRemap.get(p.photoPath) ?? p.photoPath) : null,
      }));
      await tx.insert(profile).values(mappedProfiles);
    }
    if (t.profileFields.length > 0) await tx.insert(profileFields).values(t.profileFields);
    if (t.docFolders.length > 0) await tx.insert(docFolders).values(t.docFolders);
    if (t.documents.length > 0) await tx.insert(documents).values(t.documents);
    if (t.docFiles.length > 0) {
      const mappedFiles = t.docFiles.map((f) => ({
        ...f,
        path: pathRemap.get(f.path) ?? f.path,
      }));
      await tx.insert(docFiles).values(mappedFiles);
    }
    if (t.education.length > 0) await tx.insert(education).values(t.education);
    if (t.workspaces?.length) await tx.insert(workspaces).values(t.workspaces);
    if (t.accounts?.length) await tx.insert(accounts).values(t.accounts);
    if (t.categories?.length) await tx.insert(categories).values(t.categories);
    if (t.transactions?.length) await tx.insert(transactions).values(t.transactions);
    if (t.budgets?.length) await tx.insert(budgets).values(t.budgets);
    if (t.bills?.length) await tx.insert(bills).values(t.bills);
    if (t.loans?.length) await tx.insert(loans).values(t.loans);
    if (t.importantDays?.length) await tx.insert(importantDays).values(t.importantDays);
    if (t.monthlyReviews?.length) await tx.insert(monthlyReviews).values(t.monthlyReviews);
    if (t.goals?.length) await tx.insert(goals).values(t.goals);
    if (t.milestones?.length) await tx.insert(milestones).values(t.milestones);
    if (t.ideas?.length) await tx.insert(ideas).values(t.ideas);
    if (t.notes?.length) await tx.insert(notes).values(t.notes);
    if (t.checklists?.length) await tx.insert(checklists).values(t.checklists);
    if (t.checklistItems?.length) await tx.insert(checklistItems).values(t.checklistItems);
  });
}

export async function exportAndShareEncryptedBackup(password: string): Promise<string> {
  if (Platform.OS === 'web') {
    throw new Error('Encrypted ZIP backup native Android/iOS build par supported hai');
  }
  const snapshot = await collectBackupSnapshot();
  const binaryMap = new Map<string, Uint8Array>();

  let idx = 0;
  for (const row of snapshot.tables.docFiles) {
    idx += 1;
    const f = new File(row.path);
    if (f.exists) {
      const name = extractArchiveFileName(row.path, idx);
      binaryMap.set(name, await f.bytes());
      row.path = name;
    }
  }

  for (const p of snapshot.tables.profile) {
    if (p.photoPath) {
      idx += 1;
      const f = new File(p.photoPath);
      if (f.exists) {
        const name = extractArchiveFileName(p.photoPath, idx);
        binaryMap.set(name, await f.bytes());
        p.photoPath = name;
      }
    }
  }

  const zipBytes = await sealBackupArchive(snapshot, binaryMap, password);
  const fileName = `crebhar-backup-${formatLocalDateKey()}.zip`;
  const outFile = new File(Paths.cache, fileName);
  if (outFile.exists) {
    outFile.delete();
  }
  outFile.create({ intermediates: true, overwrite: true });
  outFile.write(zipBytes);

  const nowIso = new Date().toISOString();
  await saveLastBackupAt(nowIso);
  void schedule30DayBackupReminder();

  await shareLocalFile(outFile.uri, 'application/zip', 'Encrypted Crebhar Backup');
  return outFile.uri;
}

export async function restoreEncryptedBackupFromFile(
  zipUri: string,
  password: string
): Promise<{ docsCount: number; tasksCount: number }> {
  if (Platform.OS === 'web') {
    throw new Error('Restore native Android/iOS build par supported hai');
  }
  const picked = new File(zipUri);
  const zipBytes = await picked.bytes();
  const { snapshot, files } = await unsealBackupArchive(zipBytes, password);

  clearAllPrivateVaultFiles();
  const vaultDir = new Directory(Paths.document, 'crebhar-vault');
  vaultDir.create({ intermediates: true, idempotent: true });

  const pathRemap = new Map<string, string>();
  for (const [name, content] of files.entries()) {
    const dest = new File(vaultDir, name);
    dest.create({ intermediates: true, overwrite: true });
    dest.write(content);
    pathRemap.set(name, dest.uri);
  }

  await applySnapshotToDatabase(snapshot, pathRemap);
  return {
    docsCount: snapshot.tables.documents.length,
    tasksCount: snapshot.tables.tasks.length,
  };
}

export async function exportTasksCsvAndShare(): Promise<void> {
  const snapshot = await collectBackupSnapshot();
  const csv = rowsToCsv(
    ['id', 'title', 'notes', 'dueAt', 'priority', 'repeatRule', 'alarmOn', 'doneAt', 'createdAt'],
    snapshot.tables.tasks.map((t) => [
      t.id,
      t.title,
      t.notes,
      t.dueAt,
      t.priority,
      t.repeatRule,
      t.alarmOn ? 'true' : 'false',
      t.doneAt,
      t.createdAt,
    ])
  );
  if (Platform.OS === 'web') return;
  const file = new File(Paths.cache, `crebhar-tasks-${formatLocalDateKey()}.csv`);
  if (file.exists) file.delete();
  file.create({ intermediates: true, overwrite: true });
  file.write(csv);
  await shareLocalFile(file.uri, 'text/csv', 'Export Crebhar Tasks CSV');
}

export async function exportSnapshotJsonAndShare(): Promise<void> {
  const snapshot = await collectBackupSnapshot();
  const safeJson = JSON.stringify(snapshot, null, 2);
  if (Platform.OS === 'web') return;
  const file = new File(Paths.cache, `crebhar-data-${formatLocalDateKey()}.json`);
  if (file.exists) file.delete();
  file.create({ intermediates: true, overwrite: true });
  file.write(safeJson);
  await shareLocalFile(file.uri, 'application/json', 'Export Crebhar JSON');
}
