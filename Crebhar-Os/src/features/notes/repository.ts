import { desc, eq } from 'drizzle-orm';

import { getDb, notes, type CrebharDatabase, type NoteRowRecord } from '@/core/db';
import { isForbiddenSecretKey } from '@/core/security';

import type { CreateNoteInput, NoteItem, UpdateNoteInput } from './types';

function parseTagsJson(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
    }
    return [];
  } catch {
    return [];
  }
}

function mapNote(row: NoteRowRecord): NoteItem {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    folder: row.folder,
    title: row.title,
    body: row.body,
    tags: parseTagsJson(row.tagsJson),
    pinned: Boolean(row.pinned),
    isPrivate: Boolean(row.isPrivate),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function assertSafeNoteText(title: string, body: string): void {
  if (isForbiddenSecretKey(title) || isForbiddenSecretKey(body)) {
    throw new Error(
      'Security rule: Password, OTP, CVV, UPI/ATM PIN ya card number notes me store mat karo'
    );
  }
}

export async function listNotesRecords(database?: CrebharDatabase): Promise<NoteItem[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(notes).orderBy(desc(notes.pinned), desc(notes.updatedAt));
  return rows.map(mapNote);
}

export async function createNoteRecord(
  input: CreateNoteInput,
  database?: CrebharDatabase
): Promise<NoteItem> {
  const title = input.title.trim();
  if (!title) throw new Error('Note title khali nahi ho sakta');
  if (!Number.isInteger(input.workspaceId) || input.workspaceId <= 0) {
    throw new Error('Note ke liye workspace chuno');
  }
  const body = (input.body ?? '').trim();
  assertSafeNoteText(title, body);

  const cleanTags = (input.tags ?? []).map((t) => t.trim()).filter((t) => t.length > 0);
  const nowIso = new Date().toISOString();
  const db = database ?? (await getDb());

  const inserted = await db
    .insert(notes)
    .values({
      workspaceId: input.workspaceId,
      folder: input.folder?.trim() || 'General',
      title,
      body,
      tagsJson: JSON.stringify(cleanTags),
      pinned: input.pinned ?? false,
      isPrivate: input.isPrivate ?? false,
      createdAt: nowIso,
      updatedAt: nowIso,
    })
    .returning();

  if (!inserted[0]) throw new Error('Note save nahi ho paya');
  return mapNote(inserted[0]);
}

export async function updateNoteRecord(
  noteId: number,
  patch: UpdateNoteInput,
  database?: CrebharDatabase
): Promise<NoteItem | null> {
  assertSafeNoteText(patch.title ?? '', patch.body ?? '');
  const db = database ?? (await getDb());
  const nowIso = new Date().toISOString();

  const updated = await db
    .update(notes)
    .set({
      ...(patch.folder !== undefined ? { folder: patch.folder.trim() || 'General' } : {}),
      ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
      ...(patch.body !== undefined ? { body: patch.body } : {}),
      ...(patch.tags !== undefined ? { tagsJson: JSON.stringify(patch.tags) } : {}),
      ...(patch.pinned !== undefined ? { pinned: patch.pinned } : {}),
      ...(patch.isPrivate !== undefined ? { isPrivate: patch.isPrivate } : {}),
      updatedAt: nowIso,
    })
    .where(eq(notes.id, noteId))
    .returning();
  return updated[0] ? mapNote(updated[0]) : null;
}

export async function deleteNoteRecord(
  noteId: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  const deleted = await db.delete(notes).where(eq(notes.id, noteId)).returning({ id: notes.id });
  return deleted.length > 0;
}
