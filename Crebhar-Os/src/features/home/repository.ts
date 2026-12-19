import { desc, eq } from 'drizzle-orm';

import { getDb, homeItems, type CrebharDatabase, type HomeItemRowRecord } from '@/core/db';

import type { CreateHomeItemInput, HomeItem, HomeItemKind } from './types';

function toKind(raw: string): HomeItemKind {
  if (raw === 'chore' || raw === 'maintenance' || raw === 'warranty') return raw;
  return 'grocery';
}

const mapHomeItem = (r: HomeItemRowRecord): HomeItem => ({
  id: r.id,
  workspaceId: r.workspaceId,
  kind: toKind(r.kind),
  title: r.title,
  quantityOrCadence: r.quantityOrCadence ?? null,
  dueDate: r.dueDate ?? null,
  done: Boolean(r.done),
  documentId: r.documentId ?? null,
  notes: r.notes ?? null,
  createdAt: r.createdAt,
});

export async function listHomeItemsRecords(database?: CrebharDatabase): Promise<HomeItem[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(homeItems).orderBy(desc(homeItems.id));
  return rows.map(mapHomeItem);
}

export async function createHomeItemRecord(
  input: CreateHomeItemInput,
  database?: CrebharDatabase
): Promise<HomeItem> {
  const title = input.title.trim();
  if (!title) throw new Error('Item naam likho');
  const db = database ?? (await getDb());
  const ins = await db
    .insert(homeItems)
    .values({
      workspaceId: input.workspaceId,
      kind: input.kind,
      title,
      quantityOrCadence: input.quantityOrCadence?.trim() || null,
      dueDate: input.dueDate?.trim() || null,
      done: false,
      documentId: input.documentId ?? null,
      notes: input.notes?.trim() || null,
      createdAt: new Date().toISOString(),
    })
    .returning();
  if (!ins[0]) throw new Error('Home item save nahi ho paya');
  return mapHomeItem(ins[0]);
}

export async function updateHomeItemRecord(
  id: number,
  patch: {
    done?: boolean;
    documentId?: number | null;
    title?: string;
    quantityOrCadence?: string | null;
    dueDate?: string | null;
  },
  database?: CrebharDatabase
): Promise<HomeItem | null> {
  const db = database ?? (await getDb());
  const nextTitle = patch.title !== undefined ? patch.title.trim() : undefined;
  if (nextTitle !== undefined && !nextTitle) throw new Error('Item naam likho');
  const upd = await db
    .update(homeItems)
    .set({
      ...(patch.done !== undefined ? { done: patch.done } : {}),
      ...(patch.documentId !== undefined ? { documentId: patch.documentId } : {}),
      ...(nextTitle !== undefined ? { title: nextTitle } : {}),
      ...(patch.quantityOrCadence !== undefined
        ? { quantityOrCadence: patch.quantityOrCadence?.trim() || null }
        : {}),
      ...(patch.dueDate !== undefined ? { dueDate: patch.dueDate?.trim() || null } : {}),
    })
    .where(eq(homeItems.id, id))
    .returning();
  return upd[0] ? mapHomeItem(upd[0]) : null;
}

export async function deleteHomeItemRecord(
  id: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  const del = await db
    .delete(homeItems)
    .where(eq(homeItems.id, id))
    .returning({ id: homeItems.id });
  return del.length > 0;
}
