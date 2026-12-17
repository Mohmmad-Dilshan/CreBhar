import { asc, eq } from 'drizzle-orm';

import { getDb, tasks, type CrebharDatabase, type TaskRowRecord } from '@/core/db';
import {
  buildLocalIsoDateTime,
  deriveRoutineBlockKey,
  extractTimeFromIso,
  normalizeTimeHHMM,
} from '@/core/utils/date';

import type { CreateTaskInput, DayChipChoice, Task, TaskPriority } from './types';

function toTaskPriority(val: number): TaskPriority {
  if (val === 0 || val === 2) return val;
  return 1;
}

export function mapRecordToTask(row: TaskRowRecord): Task {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes ?? null,
    dueAt: row.dueAt ?? null,
    block: row.block ?? null,
    priority: toTaskPriority(row.priority),
    repeatRule: row.repeatRule ?? null,
    alarmOn: Boolean(row.alarmOn),
    notifId: row.notifId ?? null,
    workspaceId: row.workspaceId ?? null,
    categoryId: row.categoryId ?? null,
    projectId: row.projectId ?? null,
    tripId: row.tripId ?? null,
    subjectId: row.subjectId ?? null,
    goalId: row.goalId ?? null,
    module: row.module ?? null,
    doneAt: row.doneAt ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function dayChoiceToOffset(choice: DayChipChoice): number | null {
  if (choice === 'today') return 0;
  if (choice === 'tomorrow') return 1;
  if (choice === 'dayAfter') return 2;
  return null;
}

function resolveDueAtAndBlock(
  input: CreateTaskInput,
  referenceDate: Date
): { dueAt: string | null; block: string | null } {
  if (input.explicitDueAt !== undefined) {
    const time = extractTimeFromIso(input.explicitDueAt);
    return {
      dueAt: input.explicitDueAt,
      block: deriveRoutineBlockKey(time),
    };
  }
  if (input.dayChoice === 'none') {
    return { dueAt: null, block: null };
  }
  if (input.dayChoice === 'custom' && input.customDateKey) {
    const cleanTime = normalizeTimeHHMM(input.timeHHMM);
    return {
      dueAt: `${input.customDateKey}T${cleanTime}:00`,
      block: deriveRoutineBlockKey(cleanTime),
    };
  }
  const offset = dayChoiceToOffset(input.dayChoice);
  if (offset === null) {
    return { dueAt: null, block: null };
  }
  return {
    dueAt: buildLocalIsoDateTime(offset, input.timeHHMM, referenceDate),
    block: deriveRoutineBlockKey(input.timeHHMM),
  };
}

export async function listAllTasks(database?: CrebharDatabase): Promise<Task[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(tasks).orderBy(asc(tasks.id));
  return rows.map(mapRecordToTask);
}

export async function createTaskRecord(
  input: CreateTaskInput,
  database?: CrebharDatabase,
  referenceDate: Date = new Date()
): Promise<Task> {
  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    throw new Error('Task title khali nahi ho sakta');
  }

  const db = database ?? (await getDb());
  const { dueAt, block } = resolveDueAtAndBlock(input, referenceDate);
  const nowIso = new Date().toISOString();
  const cleanNotes = input.notes?.trim() ? input.notes.trim() : null;

  const inserted = await db
    .insert(tasks)
    .values({
      title: trimmedTitle,
      notes: cleanNotes,
      dueAt,
      block,
      priority: input.priority,
      repeatRule: input.repeatRule ?? null,
      alarmOn: dueAt ? input.alarmOn : false,
      workspaceId: input.workspaceId ?? null,
      categoryId: input.categoryId ?? null,
      projectId: input.projectId ?? null,
      tripId: input.tripId ?? null,
      subjectId: input.subjectId ?? null,
      goalId: input.goalId ?? null,
      module: input.module ?? null,
      doneAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    })
    .returning();

  const row = inserted[0];
  if (!row) {
    throw new Error('Task save nahi ho paya');
  }
  return mapRecordToTask(row);
}

export async function updateTaskRecord(
  taskId: number,
  input: CreateTaskInput,
  notifId: string | null,
  database?: CrebharDatabase,
  referenceDate: Date = new Date()
): Promise<Task | null> {
  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    throw new Error('Task title khali nahi ho sakta');
  }

  const db = database ?? (await getDb());
  const { dueAt, block } = resolveDueAtAndBlock(input, referenceDate);
  const nowIso = new Date().toISOString();
  const cleanNotes = input.notes?.trim() ? input.notes.trim() : null;

  const updated = await db
    .update(tasks)
    .set({
      title: trimmedTitle,
      notes: cleanNotes,
      dueAt,
      block,
      priority: input.priority,
      repeatRule: input.repeatRule ?? null,
      alarmOn: dueAt ? input.alarmOn : false,
      workspaceId: input.workspaceId !== undefined ? input.workspaceId : undefined,
      categoryId: input.categoryId !== undefined ? input.categoryId : undefined,
      goalId: input.goalId !== undefined ? input.goalId : undefined,
      notifId,
      updatedAt: nowIso,
    })
    .where(eq(tasks.id, taskId))
    .returning();

  const row = updated[0];
  return row ? mapRecordToTask(row) : null;
}

export async function setTaskDoneState(
  taskId: number,
  done: boolean,
  database?: CrebharDatabase
): Promise<Task | null> {
  const db = database ?? (await getDb());
  const nowIso = new Date().toISOString();
  const nextDoneAt = done ? nowIso : null;

  const updated = await db
    .update(tasks)
    .set({
      doneAt: nextDoneAt,
      updatedAt: nowIso,
    })
    .where(eq(tasks.id, taskId))
    .returning();

  const row = updated[0];
  return row ? mapRecordToTask(row) : null;
}

export async function updateTaskNotifId(
  taskId: number,
  notifId: string | null,
  database?: CrebharDatabase
): Promise<Task | null> {
  const db = database ?? (await getDb());
  const nowIso = new Date().toISOString();
  const updated = await db
    .update(tasks)
    .set({ notifId, updatedAt: nowIso })
    .where(eq(tasks.id, taskId))
    .returning();

  const row = updated[0];
  return row ? mapRecordToTask(row) : null;
}

export async function updateTaskAlarmFields(
  taskId: number,
  fields: {
    alarmOn: boolean;
    notifId: string | null;
    dueAt?: string | null;
    block?: string | null;
  },
  database?: CrebharDatabase
): Promise<Task | null> {
  const db = database ?? (await getDb());
  const nowIso = new Date().toISOString();
  const patch: {
    alarmOn: boolean;
    notifId: string | null;
    updatedAt: string;
    dueAt?: string | null;
    block?: string | null;
  } = {
    alarmOn: fields.alarmOn,
    notifId: fields.notifId,
    updatedAt: nowIso,
  };
  if (fields.dueAt !== undefined) {
    patch.dueAt = fields.dueAt;
  }
  if (fields.block !== undefined) {
    patch.block = fields.block;
  }

  const updated = await db.update(tasks).set(patch).where(eq(tasks.id, taskId)).returning();
  const row = updated[0];
  return row ? mapRecordToTask(row) : null;
}

export async function deleteTaskRecord(
  taskId: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  const deleted = await db.delete(tasks).where(eq(tasks.id, taskId)).returning({ id: tasks.id });
  return deleted.length > 0;
}

export async function restoreTaskRecord(task: Task, database?: CrebharDatabase): Promise<Task> {
  const db = database ?? (await getDb());
  const inserted = await db
    .insert(tasks)
    .values({
      id: task.id,
      title: task.title,
      notes: task.notes,
      dueAt: task.dueAt,
      block: task.block,
      priority: task.priority,
      repeatRule: task.repeatRule,
      alarmOn: task.alarmOn,
      notifId: task.notifId,
      workspaceId: task.workspaceId,
      categoryId: task.categoryId,
      projectId: task.projectId,
      tripId: task.tripId,
      subjectId: task.subjectId,
      goalId: task.goalId,
      module: task.module,
      doneAt: task.doneAt,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    })
    .returning();

  const row = inserted[0];
  if (!row) {
    throw new Error('Deleted task wapas nahi aa paya');
  }
  return mapRecordToTask(row);
}
