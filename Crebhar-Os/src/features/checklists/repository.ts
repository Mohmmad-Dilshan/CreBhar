import { asc, desc, eq } from 'drizzle-orm';

import {
  checklistItems,
  checklists,
  getDb,
  type ChecklistItemRowRecord,
  type ChecklistRowRecord,
  type CrebharDatabase,
} from '@/core/db';

import type { Checklist, ChecklistItem, ChecklistTemplateKind } from './types';

function toTemplateKind(raw: string): ChecklistTemplateKind {
  if (raw === 'job' || raw === 'kyc' || raw === 'travel' || raw === 'admission') {
    return raw;
  }
  return 'custom';
}

function mapChecklist(row: ChecklistRowRecord): Checklist {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    title: row.title,
    templateKind: toTemplateKind(row.templateKind),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapChecklistItem(row: ChecklistItemRowRecord): ChecklistItem {
  return {
    id: row.id,
    checklistId: row.checklistId,
    title: row.title,
    done: Boolean(row.done),
    documentId: row.documentId ?? null,
    sortOrder: row.sortOrder,
  };
}

export async function listChecklistsRecords(database?: CrebharDatabase): Promise<Checklist[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(checklists).orderBy(desc(checklists.id));
  return rows.map(mapChecklist);
}

export async function listChecklistItemsRecords(
  database?: CrebharDatabase
): Promise<ChecklistItem[]> {
  const db = database ?? (await getDb());
  const rows = await db
    .select()
    .from(checklistItems)
    .orderBy(asc(checklistItems.sortOrder), asc(checklistItems.id));
  return rows.map(mapChecklistItem);
}

export async function createChecklistWithItemsRecord(
  params: {
    workspaceId: number;
    title: string;
    templateKind: ChecklistTemplateKind;
    initialItems: readonly string[];
  },
  database?: CrebharDatabase
): Promise<{ checklist: Checklist; items: ChecklistItem[] }> {
  const title = params.title.trim();
  if (!title) throw new Error('Checklist naam khali nahi ho sakta');
  const db = database ?? (await getDb());
  const nowIso = new Date().toISOString();

  const inserted = await db
    .insert(checklists)
    .values({
      workspaceId: params.workspaceId,
      title,
      templateKind: params.templateKind,
      createdAt: nowIso,
      updatedAt: nowIso,
    })
    .returning();
  const row = inserted[0];
  if (!row) throw new Error('Checklist save nahi ho payi');

  const items: ChecklistItem[] = [];
  for (let i = 0; i < params.initialItems.length; i += 1) {
    const label = params.initialItems[i]?.trim();
    if (!label) continue;
    const itemIns = await db
      .insert(checklistItems)
      .values({
        checklistId: row.id,
        title: label,
        done: false,
        documentId: null,
        sortOrder: i,
      })
      .returning();
    if (itemIns[0]) items.push(mapChecklistItem(itemIns[0]));
  }

  return { checklist: mapChecklist(row), items };
}

export async function addChecklistItemRecord(
  checklistId: number,
  title: string,
  database?: CrebharDatabase
): Promise<ChecklistItem> {
  const clean = title.trim();
  if (!clean) throw new Error('Item title likho');
  const db = database ?? (await getDb());
  const inserted = await db
    .insert(checklistItems)
    .values({
      checklistId,
      title: clean,
      done: false,
      documentId: null,
      sortOrder: 99,
    })
    .returning();
  if (!inserted[0]) throw new Error('Item save nahi ho paya');
  return mapChecklistItem(inserted[0]);
}

export async function updateChecklistItemRecord(
  itemId: number,
  patch: { done?: boolean; documentId?: number | null },
  database?: CrebharDatabase
): Promise<ChecklistItem | null> {
  const db = database ?? (await getDb());
  const updated = await db
    .update(checklistItems)
    .set({
      ...(patch.done !== undefined ? { done: patch.done } : {}),
      ...(patch.documentId !== undefined ? { documentId: patch.documentId } : {}),
    })
    .where(eq(checklistItems.id, itemId))
    .returning();
  return updated[0] ? mapChecklistItem(updated[0]) : null;
}

export async function deleteChecklistRecord(
  checklistId: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  await db.delete(checklistItems).where(eq(checklistItems.checklistId, checklistId));
  const deleted = await db
    .delete(checklists)
    .where(eq(checklists.id, checklistId))
    .returning({ id: checklists.id });
  return deleted.length > 0;
}

export async function deleteChecklistItemRecord(
  itemId: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  const deleted = await db
    .delete(checklistItems)
    .where(eq(checklistItems.id, itemId))
    .returning({ id: checklistItems.id });
  return deleted.length > 0;
}
