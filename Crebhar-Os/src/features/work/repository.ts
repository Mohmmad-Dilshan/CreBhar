import { desc, eq } from 'drizzle-orm';

import {
  getDb,
  projects,
  timeEntries,
  workLogs,
  type CrebharDatabase,
  type ProjectRowRecord,
  type TimeEntryRowRecord,
  type WorkLogRowRecord,
} from '@/core/db';

import type { ProjectStatus, WorkLogItem, WorkProject, WorkTimeEntry } from './types';

function toProjectStatus(raw: string): ProjectStatus {
  if (raw === 'on_hold' || raw === 'done') return raw;
  return 'active';
}

const mapProject = (r: ProjectRowRecord): WorkProject => ({
  id: r.id,
  workspaceId: r.workspaceId,
  name: r.name,
  clientName: r.clientName ?? null,
  status: toProjectStatus(r.status),
  deadline: r.deadline ?? null,
  billingNote: r.billingNote ?? null,
  createdAt: r.createdAt,
});

const mapTimeEntry = (r: TimeEntryRowRecord): WorkTimeEntry => ({
  id: r.id,
  projectId: r.projectId,
  workspaceId: r.workspaceId,
  startedAt: r.startedAt,
  endedAt: r.endedAt,
  durationMinutes: r.durationMinutes,
  note: r.note ?? null,
});

const mapWorkLog = (r: WorkLogRowRecord): WorkLogItem => ({
  id: r.id,
  workspaceId: r.workspaceId,
  projectId: r.projectId ?? null,
  date: r.date,
  summary: r.summary,
  nextAction: r.nextAction ?? null,
  invoiceDueDate: r.invoiceDueDate ?? null,
  invoiceSettled: Boolean(r.invoiceSettled),
  createdAt: r.createdAt,
});

export async function listAllWorkData(database?: CrebharDatabase): Promise<{
  projects: WorkProject[];
  timeEntries: WorkTimeEntry[];
  workLogs: WorkLogItem[];
}> {
  const db = database ?? (await getDb());
  const [projRows, entryRows, logRows] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.id)),
    db.select().from(timeEntries).orderBy(desc(timeEntries.id)),
    db.select().from(workLogs).orderBy(desc(workLogs.date), desc(workLogs.id)),
  ]);
  return {
    projects: projRows.map(mapProject),
    timeEntries: entryRows.map(mapTimeEntry),
    workLogs: logRows.map(mapWorkLog),
  };
}

export async function createProjectRecord(
  input: {
    workspaceId: number;
    name: string;
    clientName?: string | null;
    deadline?: string | null;
    billingNote?: string | null;
  },
  database?: CrebharDatabase
): Promise<WorkProject> {
  const name = input.name.trim();
  if (!name) throw new Error('Project naam khali nahi ho sakta');
  const db = database ?? (await getDb());
  const ins = await db
    .insert(projects)
    .values({
      workspaceId: input.workspaceId,
      name,
      clientName: input.clientName?.trim() || null,
      status: 'active',
      deadline: input.deadline?.trim() || null,
      billingNote: input.billingNote?.trim() || null,
      createdAt: new Date().toISOString(),
    })
    .returning();
  if (!ins[0]) throw new Error('Project save nahi ho paya');
  return mapProject(ins[0]);
}

export async function updateProjectRecord(
  id: number,
  patch: { name?: string; clientName?: string | null },
  database?: CrebharDatabase
): Promise<WorkProject | null> {
  const db = database ?? (await getDb());
  const nextName = patch.name !== undefined ? patch.name.trim() : undefined;
  if (nextName !== undefined && !nextName) throw new Error('Project naam khali nahi ho sakta');
  const upd = await db
    .update(projects)
    .set({
      ...(nextName !== undefined ? { name: nextName } : {}),
      ...(patch.clientName !== undefined ? { clientName: patch.clientName?.trim() || null } : {}),
    })
    .where(eq(projects.id, id))
    .returning();
  return upd[0] ? mapProject(upd[0]) : null;
}

export async function deleteProjectRecord(
  id: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  await db.delete(timeEntries).where(eq(timeEntries.projectId, id));
  const del = await db.delete(projects).where(eq(projects.id, id)).returning({ id: projects.id });
  return del.length > 0;
}

export async function deleteWorkLogRecord(
  id: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  const del = await db.delete(workLogs).where(eq(workLogs.id, id)).returning({ id: workLogs.id });
  return del.length > 0;
}

export async function updateProjectStatusRecord(
  id: number,
  status: ProjectStatus,
  database?: CrebharDatabase
): Promise<WorkProject | null> {
  const db = database ?? (await getDb());
  const upd = await db.update(projects).set({ status }).where(eq(projects.id, id)).returning();
  return upd[0] ? mapProject(upd[0]) : null;
}

export async function createTimeEntryRecord(
  input: {
    projectId: number;
    workspaceId: number;
    startedAt: string;
    endedAt: string;
    durationMinutes: number;
    note?: string | null;
  },
  database?: CrebharDatabase
): Promise<WorkTimeEntry> {
  const db = database ?? (await getDb());
  const ins = await db
    .insert(timeEntries)
    .values({
      projectId: input.projectId,
      workspaceId: input.workspaceId,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
      durationMinutes: Math.max(1, Math.trunc(input.durationMinutes)),
      note: input.note?.trim() || null,
    })
    .returning();
  if (!ins[0]) throw new Error('Time entry save nahi ho payi');
  return mapTimeEntry(ins[0]);
}

export async function createWorkLogRecord(
  input: {
    workspaceId: number;
    projectId?: number | null;
    date: string;
    summary: string;
    nextAction?: string | null;
    invoiceDueDate?: string | null;
  },
  database?: CrebharDatabase
): Promise<WorkLogItem> {
  const summary = input.summary.trim();
  if (!summary) throw new Error('Work log summary likho');
  const db = database ?? (await getDb());
  const ins = await db
    .insert(workLogs)
    .values({
      workspaceId: input.workspaceId,
      projectId: input.projectId ?? null,
      date: input.date,
      summary,
      nextAction: input.nextAction?.trim() || null,
      invoiceDueDate: input.invoiceDueDate?.trim() || null,
      invoiceSettled: false,
      createdAt: new Date().toISOString(),
    })
    .returning();
  if (!ins[0]) throw new Error('Work log save nahi ho paya');
  return mapWorkLog(ins[0]);
}

export async function toggleInvoiceSettledRecord(
  id: number,
  settled: boolean,
  database?: CrebharDatabase
): Promise<WorkLogItem | null> {
  const db = database ?? (await getDb());
  const upd = await db
    .update(workLogs)
    .set({ invoiceSettled: settled })
    .where(eq(workLogs.id, id))
    .returning();
  return upd[0] ? mapWorkLog(upd[0]) : null;
}

export function sumProjectMinutes(entries: readonly WorkTimeEntry[], projectId: number): number {
  return entries
    .filter((e) => e.projectId === projectId)
    .reduce((acc, e) => acc + Math.max(0, e.durationMinutes), 0);
}
