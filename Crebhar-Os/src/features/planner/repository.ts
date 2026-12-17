import { asc, desc, eq } from 'drizzle-orm';

import {
  getDb,
  importantDays,
  monthlyReviews,
  type CrebharDatabase,
  type ImportantDayRowRecord,
  type MonthlyReviewRowRecord,
} from '@/core/db';

import { isValidDateKey } from './calendar';
import type {
  CreateImportantDayInput,
  ImportantDay,
  ImportantDayKind,
  MonthlyReview,
  SaveMonthlyReviewInput,
} from './types';

function toKind(raw: string): ImportantDayKind {
  if (
    raw === 'birthday' ||
    raw === 'anniversary' ||
    raw === 'deadline' ||
    raw === 'renewal' ||
    raw === 'exam' ||
    raw === 'custom'
  ) {
    return raw;
  }
  return 'custom';
}

function mapImportantDay(row: ImportantDayRowRecord): ImportantDay {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    kind: toKind(row.kind),
    repeatYearly: Boolean(row.repeatYearly),
    remindDaysBefore: row.remindDaysBefore,
    workspaceId: row.workspaceId ?? null,
    notifId: row.notifId ?? null,
    note: row.note ?? null,
    createdAt: row.createdAt,
  };
}

function parseTopFocus(rawJson: string): string[] {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .slice(0, 3);
    }
    return [];
  } catch {
    return [];
  }
}

function mapMonthlyReview(row: MonthlyReviewRowRecord): MonthlyReview {
  return {
    id: row.id,
    workspaceId: row.workspaceId ?? null,
    month: row.month,
    topFocus: parseTopFocus(row.topFocusJson),
    wins: row.wins ?? null,
    misses: row.misses ?? null,
    nextFocus: row.nextFocus ?? null,
    updatedAt: row.updatedAt,
  };
}

export async function listImportantDayRecords(database?: CrebharDatabase): Promise<ImportantDay[]> {
  const db = database ?? (await getDb());
  const rows = await db
    .select()
    .from(importantDays)
    .orderBy(asc(importantDays.date), asc(importantDays.id));
  return rows.map(mapImportantDay);
}

export async function createImportantDayRecord(
  input: CreateImportantDayInput,
  notifId: string | null = null,
  database?: CrebharDatabase
): Promise<ImportantDay> {
  const title = input.title.trim();
  if (!title) throw new Error('Important day title khali nahi ho sakta');
  if (!isValidDateKey(input.date)) {
    throw new Error('Date YYYY-MM-DD format me daalo (e.g. 2026-08-15)');
  }

  const db = database ?? (await getDb());
  const nowIso = new Date().toISOString();
  const inserted = await db
    .insert(importantDays)
    .values({
      title,
      date: input.date.trim(),
      kind: input.kind ?? 'custom',
      repeatYearly: input.repeatYearly ?? true,
      remindDaysBefore: Math.max(0, Math.min(60, Math.trunc(input.remindDaysBefore ?? 1))),
      workspaceId: input.workspaceId ?? null,
      notifId,
      note: input.note?.trim() ? input.note.trim() : null,
      createdAt: nowIso,
    })
    .returning();

  if (!inserted[0]) throw new Error('Important day save nahi ho paya');
  return mapImportantDay(inserted[0]);
}

export async function updateImportantDayNotifRecord(
  id: number,
  notifId: string | null,
  database?: CrebharDatabase
): Promise<ImportantDay | null> {
  const db = database ?? (await getDb());
  const updated = await db
    .update(importantDays)
    .set({ notifId })
    .where(eq(importantDays.id, id))
    .returning();
  return updated[0] ? mapImportantDay(updated[0]) : null;
}

export async function deleteImportantDayRecord(
  id: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  const deleted = await db
    .delete(importantDays)
    .where(eq(importantDays.id, id))
    .returning({ id: importantDays.id });
  return deleted.length > 0;
}

export async function listMonthlyReviewRecords(
  database?: CrebharDatabase
): Promise<MonthlyReview[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(monthlyReviews).orderBy(desc(monthlyReviews.month));
  return rows.map(mapMonthlyReview);
}

export async function upsertMonthlyReviewRecord(
  input: SaveMonthlyReviewInput,
  database?: CrebharDatabase
): Promise<MonthlyReview> {
  if (!/^\d{4}-\d{2}$/.test(input.month.trim())) {
    throw new Error('Month YYYY-MM format me hona chahiye');
  }
  const db = database ?? (await getDb());
  const existing = await db.select().from(monthlyReviews);
  const wsId = input.workspaceId ?? null;
  const matched = existing.find((r) => r.month === input.month && (r.workspaceId ?? null) === wsId);

  const cleanTop = input.topFocus
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .slice(0, 3);
  const nowIso = new Date().toISOString();

  if (matched) {
    const updated = await db
      .update(monthlyReviews)
      .set({
        topFocusJson: JSON.stringify(cleanTop),
        wins: input.wins?.trim() ? input.wins.trim() : null,
        misses: input.misses?.trim() ? input.misses.trim() : null,
        nextFocus: input.nextFocus?.trim() ? input.nextFocus.trim() : null,
        updatedAt: nowIso,
      })
      .where(eq(monthlyReviews.id, matched.id))
      .returning();
    if (!updated[0]) throw new Error('Monthly review update nahi ho paya');
    return mapMonthlyReview(updated[0]);
  }

  const inserted = await db
    .insert(monthlyReviews)
    .values({
      workspaceId: wsId,
      month: input.month,
      topFocusJson: JSON.stringify(cleanTop),
      wins: input.wins?.trim() ? input.wins.trim() : null,
      misses: input.misses?.trim() ? input.misses.trim() : null,
      nextFocus: input.nextFocus?.trim() ? input.nextFocus.trim() : null,
      updatedAt: nowIso,
    })
    .returning();
  if (!inserted[0]) throw new Error('Monthly review save nahi ho paya');
  return mapMonthlyReview(inserted[0]);
}
