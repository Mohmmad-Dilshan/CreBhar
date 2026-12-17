import { asc, desc, eq } from 'drizzle-orm';

import {
  docFiles,
  docFolders,
  documents,
  education,
  getDb,
  type CrebharDatabase,
  type DocFileRowRecord,
  type DocFolderRowRecord,
  type DocumentRowRecord,
  type EducationRowRecord,
} from '@/core/db';
import {
  deletePrivateVaultFile,
  importFileToPrivateVault,
  isForbiddenSecretKey,
  sanitizeLast4,
} from '@/core/security';

import type {
  CreateDocumentInput,
  CreateEducationInput,
  EducationEntry,
  PickedPageInput,
  VaultDocFile,
  VaultDocument,
  VaultFolder,
} from './types';

export const DEFAULT_VAULT_FOLDERS: readonly { name: string; icon: string }[] = [
  { name: 'Education', icon: 'graduation-cap' },
  { name: 'Identity', icon: 'id-card' },
  { name: 'Work', icon: 'briefcase' },
  { name: 'Finance', icon: 'wallet' },
  { name: 'Travel', icon: 'plane' },
  { name: 'Medical', icon: 'heart-pulse' },
  { name: 'Projects', icon: 'folder-kanban' },
  { name: 'Others', icon: 'folder' },
] as const;

function mapFolder(row: DocFolderRowRecord): VaultFolder {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    parentId: row.parentId ?? null,
    sortOrder: row.sortOrder,
    isDefault: Boolean(row.isDefault),
  };
}

function mapDocument(row: DocumentRowRecord): VaultDocument {
  return {
    id: row.id,
    folderId: row.folderId,
    title: row.title,
    docType: row.docType,
    issuer: row.issuer ?? null,
    issueDate: row.issueDate ?? null,
    expiryDate: row.expiryDate ?? null,
    numberLast4: row.numberLast4 ?? null,
    tags: row.tags ?? null,
    notes: row.notes ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapDocFile(row: DocFileRowRecord): VaultDocFile {
  return {
    id: row.id,
    documentId: row.documentId,
    path: row.path,
    mime: row.mime,
    pageNo: row.pageNo,
    sizeBytes: row.sizeBytes,
  };
}

function mapEducation(row: EducationRowRecord): EducationEntry {
  return {
    id: row.id,
    level: row.level,
    institute: row.institute,
    boardUniv: row.boardUniv ?? null,
    year: row.year ?? null,
    score: row.score ?? null,
    scoreType: row.scoreType,
    documentId: row.documentId ?? null,
    sortOrder: row.sortOrder,
  };
}

function cleanOptional(val: string | null | undefined): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function seedDefaultFoldersIfEmpty(
  database?: CrebharDatabase
): Promise<VaultFolder[]> {
  const db = database ?? (await getDb());
  const existing = await db
    .select()
    .from(docFolders)
    .orderBy(asc(docFolders.sortOrder), asc(docFolders.id));

  if (existing.length > 0) {
    return existing.map(mapFolder);
  }

  for (let i = 0; i < DEFAULT_VAULT_FOLDERS.length; i += 1) {
    const def = DEFAULT_VAULT_FOLDERS[i];
    if (!def) continue;
    await db.insert(docFolders).values({
      name: def.name,
      icon: def.icon,
      parentId: null,
      sortOrder: i,
      isDefault: true,
    });
  }

  const seeded = await db
    .select()
    .from(docFolders)
    .orderBy(asc(docFolders.sortOrder), asc(docFolders.id));
  return seeded.map(mapFolder);
}

export async function createFolderRecord(
  name: string,
  parentId: number | null = null,
  database?: CrebharDatabase
): Promise<VaultFolder> {
  const cleanName = name.trim();
  if (!cleanName) {
    throw new Error('Folder ka naam likho');
  }
  const db = database ?? (await getDb());
  const inserted = await db
    .insert(docFolders)
    .values({
      name: cleanName,
      icon: 'folder',
      parentId,
      sortOrder: 99,
      isDefault: false,
    })
    .returning();

  if (!inserted[0]) {
    throw new Error('Folder nahi ban paya');
  }
  return mapFolder(inserted[0]);
}

export async function listVaultDocuments(database?: CrebharDatabase): Promise<VaultDocument[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(documents).orderBy(desc(documents.id));
  return rows.map(mapDocument);
}

export async function listAllDocFiles(database?: CrebharDatabase): Promise<VaultDocFile[]> {
  const db = database ?? (await getDb());
  const rows = await db
    .select()
    .from(docFiles)
    .orderBy(asc(docFiles.documentId), asc(docFiles.pageNo), asc(docFiles.id));
  return rows.map(mapDocFile);
}

export async function createDocumentRecord(
  input: CreateDocumentInput,
  database?: CrebharDatabase
): Promise<{ document: VaultDocument; files: VaultDocFile[] }> {
  const cleanTitle = input.title.trim();
  if (!cleanTitle) {
    throw new Error('Document ka title likho');
  }
  if (isForbiddenSecretKey(cleanTitle)) {
    throw new Error('Security rule: Passwords, OTP, PIN ya CVV Vault me store nahi kar sakte');
  }

  const db = database ?? (await getDb());
  const nowIso = new Date().toISOString();
  const maskedLast4 = sanitizeLast4(input.numberLast4);

  const inserted = await db
    .insert(documents)
    .values({
      folderId: input.folderId,
      title: cleanTitle,
      docType: cleanOptional(input.docType) ?? 'Document',
      issuer: cleanOptional(input.issuer),
      issueDate: cleanOptional(input.issueDate),
      expiryDate: cleanOptional(input.expiryDate),
      numberLast4: maskedLast4,
      tags: cleanOptional(input.tags),
      notes: cleanOptional(input.notes),
      createdAt: nowIso,
      updatedAt: nowIso,
    })
    .returning();

  const docRow = inserted[0];
  if (!docRow) {
    throw new Error('Document save nahi ho paya');
  }

  const savedFiles: VaultDocFile[] = [];
  for (let i = 0; i < input.pages.length; i += 1) {
    const page = input.pages[i];
    if (!page) continue;
    const stored = await importFileToPrivateVault(page.sourceUri, page.mime, page.originalName);
    const fileInserted = await db
      .insert(docFiles)
      .values({
        documentId: docRow.id,
        path: stored.uri,
        mime: page.mime,
        pageNo: i + 1,
        sizeBytes: stored.sizeBytes,
      })
      .returning();
    if (fileInserted[0]) {
      savedFiles.push(mapDocFile(fileInserted[0]));
    }
  }

  return {
    document: mapDocument(docRow),
    files: savedFiles,
  };
}

export async function appendPageToDocumentRecord(
  documentId: number,
  page: PickedPageInput,
  nextPageNo: number,
  database?: CrebharDatabase
): Promise<VaultDocFile> {
  const db = database ?? (await getDb());
  const stored = await importFileToPrivateVault(page.sourceUri, page.mime, page.originalName);
  const inserted = await db
    .insert(docFiles)
    .values({
      documentId,
      path: stored.uri,
      mime: page.mime,
      pageNo: nextPageNo,
      sizeBytes: stored.sizeBytes,
    })
    .returning();

  if (!inserted[0]) {
    throw new Error('Page add nahi ho paya');
  }
  return mapDocFile(inserted[0]);
}

export async function persistPageOrder(
  orderedFileIds: readonly number[],
  database?: CrebharDatabase
): Promise<void> {
  const db = database ?? (await getDb());
  for (let i = 0; i < orderedFileIds.length; i += 1) {
    const fileId = orderedFileIds[i];
    if (fileId === undefined) continue;
    await db
      .update(docFiles)
      .set({ pageNo: i + 1 })
      .where(eq(docFiles.id, fileId));
  }
}

export async function deleteDocFileRecord(
  fileId: number,
  filePath: string,
  database?: CrebharDatabase
): Promise<void> {
  const db = database ?? (await getDb());
  await db.delete(docFiles).where(eq(docFiles.id, fileId));
  deletePrivateVaultFile(filePath);
}

export async function deleteDocumentRecord(
  documentId: number,
  database?: CrebharDatabase
): Promise<void> {
  const db = database ?? (await getDb());
  const filesToDelete = await db.select().from(docFiles).where(eq(docFiles.documentId, documentId));

  for (const file of filesToDelete) {
    deletePrivateVaultFile(file.path);
  }
  await db.delete(docFiles).where(eq(docFiles.documentId, documentId));
  await db.delete(documents).where(eq(documents.id, documentId));
}

export async function listEducationEntries(database?: CrebharDatabase): Promise<EducationEntry[]> {
  const db = database ?? (await getDb());
  const rows = await db
    .select()
    .from(education)
    .orderBy(asc(education.sortOrder), asc(education.id));
  return rows.map(mapEducation);
}

export async function createEducationRecord(
  input: CreateEducationInput,
  database?: CrebharDatabase
): Promise<EducationEntry> {
  const cleanLevel = input.level.trim();
  const cleanInst = input.institute.trim();
  if (!cleanLevel || !cleanInst) {
    throw new Error('Level aur institute ka naam zaroori hai');
  }

  const db = database ?? (await getDb());
  const orderGuess = cleanLevel.includes('10')
    ? 1
    : cleanLevel.includes('12')
      ? 2
      : cleanLevel.toLowerCase().includes('bca') || cleanLevel.toLowerCase().includes('grad')
        ? 3
        : 4;

  const inserted = await db
    .insert(education)
    .values({
      level: cleanLevel,
      institute: cleanInst,
      boardUniv: cleanOptional(input.boardUniv),
      year: cleanOptional(input.year),
      score: cleanOptional(input.score),
      scoreType: cleanOptional(input.scoreType) ?? '%',
      documentId: input.documentId ?? null,
      sortOrder: orderGuess,
    })
    .returning();

  if (!inserted[0]) {
    throw new Error('Education entry save nahi ho payi');
  }
  return mapEducation(inserted[0]);
}

export async function deleteEducationRecord(
  entryId: number,
  database?: CrebharDatabase
): Promise<void> {
  const db = database ?? (await getDb());
  await db.delete(education).where(eq(education.id, entryId));
}
