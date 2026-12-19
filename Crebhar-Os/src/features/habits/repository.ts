import { asc, eq } from 'drizzle-orm';

import {
  getDb,
  habitLogs,
  habits,
  type CrebharDatabase,
  type HabitLogRowRecord,
  type HabitRowRecord,
} from '@/core/db';

import type { Habit, HabitFrequency, HabitLog } from './types';

function toFrequency(raw: string): HabitFrequency {
  if (raw === 'weekdays' || raw === 'weekly') return raw;
  return 'daily';
}

function mapHabit(row: HabitRowRecord): Habit {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    title: row.title,
    frequency: toFrequency(row.frequency),
    reminderTime: row.reminderTime ?? null,
    color: row.color,
    archived: Boolean(row.archived),
    createdAt: row.createdAt,
  };
}

function mapHabitLog(row: HabitLogRowRecord): HabitLog {
  return {
    id: row.id,
    habitId: row.habitId,
    date: row.date,
    done: Boolean(row.done),
  };
}

export async function listHabitsRecords(database?: CrebharDatabase): Promise<Habit[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(habits).orderBy(asc(habits.id));
  return rows.map(mapHabit);
}

export async function listHabitLogsRecords(database?: CrebharDatabase): Promise<HabitLog[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(habitLogs).orderBy(asc(habitLogs.date));
  return rows.map(mapHabitLog);
}

export async function createHabitRecord(
  input: {
    workspaceId: number;
    title: string;
    frequency?: HabitFrequency;
    reminderTime?: string | null;
    color?: string;
  },
  database?: CrebharDatabase
): Promise<Habit> {
  const title = input.title.trim();
  if (!title) throw new Error('Habit naam khali nahi ho sakta');
  const db = database ?? (await getDb());
  const inserted = await db
    .insert(habits)
    .values({
      workspaceId: input.workspaceId,
      title,
      frequency: input.frequency ?? 'daily',
      reminderTime: input.reminderTime ?? null,
      color: input.color ?? '#0D9488',
      archived: false,
      createdAt: new Date().toISOString(),
    })
    .returning();
  if (!inserted[0]) throw new Error('Habit save nahi ho paya');
  return mapHabit(inserted[0]);
}

export async function toggleHabitLogRecord(
  habitId: number,
  dateYYYYMMDD: string,
  database?: CrebharDatabase
): Promise<HabitLog> {
  const db = database ?? (await getDb());
  const existing = await db.select().from(habitLogs).where(eq(habitLogs.habitId, habitId));
  const hit = existing.find((l) => l.date === dateYYYYMMDD);
  if (hit) {
    const updated = await db
      .update(habitLogs)
      .set({ done: !hit.done })
      .where(eq(habitLogs.id, hit.id))
      .returning();
    if (updated[0]) return mapHabitLog(updated[0]);
  }
  const inserted = await db
    .insert(habitLogs)
    .values({ habitId, date: dateYYYYMMDD, done: true })
    .returning();
  if (!inserted[0]) throw new Error('Habit log save nahi ho paya');
  return mapHabitLog(inserted[0]);
}

export async function updateHabitRecord(
  habitId: number,
  patch: { title?: string; frequency?: HabitFrequency },
  database?: CrebharDatabase
): Promise<Habit | null> {
  const db = database ?? (await getDb());
  const nextTitle = patch.title !== undefined ? patch.title.trim() : undefined;
  if (nextTitle !== undefined && !nextTitle) throw new Error('Habit naam khali nahi ho sakta');
  const updated = await db
    .update(habits)
    .set({
      ...(nextTitle !== undefined ? { title: nextTitle } : {}),
      ...(patch.frequency !== undefined ? { frequency: patch.frequency } : {}),
    })
    .where(eq(habits.id, habitId))
    .returning();
  return updated[0] ? mapHabit(updated[0]) : null;
}

export async function deleteHabitRecord(
  habitId: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  await db.delete(habitLogs).where(eq(habitLogs.habitId, habitId));
  const deleted = await db
    .delete(habits)
    .where(eq(habits.id, habitId))
    .returning({ id: habits.id });
  return deleted.length > 0;
}
