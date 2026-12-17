import { desc } from 'drizzle-orm';

import { focusSessions, getDb, type CrebharDatabase, type FocusSessionRowRecord } from '@/core/db';

import type { CreateFocusSessionInput, FocusMode, FocusSession } from './types';

function toMode(raw: string): FocusMode {
  if (raw === '25' || raw === '50' || raw === '5') return raw;
  return 'custom';
}

function mapSession(row: FocusSessionRowRecord): FocusSession {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    taskId: row.taskId ?? null,
    subjectId: row.subjectId ?? null,
    mode: toMode(row.mode),
    plannedMinutes: row.plannedMinutes,
    actualMinutes: row.actualMinutes,
    startedAt: row.startedAt,
    endedAt: row.endedAt,
    completed: Boolean(row.completed),
    note: row.note ?? null,
  };
}

export async function listFocusSessionsRecords(
  database?: CrebharDatabase
): Promise<FocusSession[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(focusSessions).orderBy(desc(focusSessions.id));
  return rows.map(mapSession);
}

export async function createFocusSessionRecord(
  input: CreateFocusSessionInput,
  database?: CrebharDatabase
): Promise<FocusSession> {
  const db = database ?? (await getDb());
  const inserted = await db
    .insert(focusSessions)
    .values({
      workspaceId: input.workspaceId,
      taskId: input.taskId ?? null,
      subjectId: input.subjectId ?? null,
      mode: input.mode,
      plannedMinutes: Math.max(1, Math.trunc(input.plannedMinutes)),
      actualMinutes: Math.max(0, Math.trunc(input.actualMinutes)),
      startedAt: input.startedAt,
      endedAt: input.endedAt,
      completed: input.completed,
      note: input.note?.trim() ? input.note.trim() : null,
    })
    .returning();
  if (!inserted[0]) throw new Error('Focus session save nahi ho paya');
  return mapSession(inserted[0]);
}
