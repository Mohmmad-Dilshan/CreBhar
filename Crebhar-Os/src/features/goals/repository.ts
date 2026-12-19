import { asc, desc, eq } from 'drizzle-orm';

import {
  getDb,
  goals,
  milestones,
  type CrebharDatabase,
  type GoalRowRecord,
  type MilestoneRowRecord,
} from '@/core/db';

import type { CreateGoalInput, CreateMilestoneInput, Goal, GoalStatus, Milestone } from './types';

function toStatus(raw: string): GoalStatus {
  if (raw === 'done' || raw === 'paused') return raw;
  return 'active';
}

function mapGoal(row: GoalRowRecord): Goal {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    title: row.title,
    description: row.description ?? null,
    unit: row.unit,
    targetValue: row.targetValue,
    currentValue: row.currentValue,
    deadline: row.deadline ?? null,
    status: toStatus(row.status),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapMilestone(row: MilestoneRowRecord): Milestone {
  return {
    id: row.id,
    goalId: row.goalId,
    title: row.title,
    done: Boolean(row.done),
    dueDate: row.dueDate ?? null,
    sortOrder: row.sortOrder,
  };
}

export async function listGoalsRecords(database?: CrebharDatabase): Promise<Goal[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(goals).orderBy(desc(goals.id));
  return rows.map(mapGoal);
}

export async function listMilestonesRecords(database?: CrebharDatabase): Promise<Milestone[]> {
  const db = database ?? (await getDb());
  const rows = await db
    .select()
    .from(milestones)
    .orderBy(asc(milestones.sortOrder), asc(milestones.id));
  return rows.map(mapMilestone);
}

export async function createGoalRecord(
  input: CreateGoalInput,
  database?: CrebharDatabase
): Promise<Goal> {
  const title = input.title.trim();
  if (!title) throw new Error('Goal title khali nahi ho sakta');
  if (!Number.isInteger(input.workspaceId) || input.workspaceId <= 0) {
    throw new Error('Goal ke liye workspace zaroori hai');
  }
  const target = Math.max(1, Math.trunc(input.targetValue ?? 100));
  const current = Math.max(0, Math.trunc(input.currentValue ?? 0));
  const db = database ?? (await getDb());
  const nowIso = new Date().toISOString();
  const inserted = await db
    .insert(goals)
    .values({
      workspaceId: input.workspaceId,
      title,
      description: input.description?.trim() ? input.description.trim() : null,
      unit: input.unit?.trim() || '%',
      targetValue: target,
      currentValue: current,
      deadline: input.deadline?.trim() ? input.deadline.trim() : null,
      status: current >= target ? 'done' : 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    })
    .returning();
  if (!inserted[0]) throw new Error('Goal save nahi ho paya');
  return mapGoal(inserted[0]);
}

export async function updateGoalValuesRecord(
  goalId: number,
  patch: {
    title?: string;
    description?: string | null;
    unit?: string;
    targetValue?: number;
    deadline?: string | null;
    currentValue?: number;
    status?: GoalStatus;
  },
  database?: CrebharDatabase
): Promise<Goal | null> {
  const db = database ?? (await getDb());
  const nowIso = new Date().toISOString();
  const nextTitle = patch.title !== undefined ? patch.title.trim() : undefined;
  if (nextTitle !== undefined && !nextTitle) {
    throw new Error('Goal title khali nahi ho sakta');
  }
  const updated = await db
    .update(goals)
    .set({
      ...(nextTitle !== undefined ? { title: nextTitle } : {}),
      ...(patch.description !== undefined
        ? { description: patch.description?.trim() || null }
        : {}),
      ...(patch.unit !== undefined ? { unit: patch.unit.trim() || '%' } : {}),
      ...(patch.targetValue !== undefined
        ? { targetValue: Math.max(1, Math.trunc(patch.targetValue)) }
        : {}),
      ...(patch.deadline !== undefined ? { deadline: patch.deadline?.trim() || null } : {}),
      ...(patch.currentValue !== undefined
        ? { currentValue: Math.max(0, Math.trunc(patch.currentValue)) }
        : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      updatedAt: nowIso,
    })
    .where(eq(goals.id, goalId))
    .returning();
  return updated[0] ? mapGoal(updated[0]) : null;
}

export async function deleteGoalRecord(
  goalId: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  await db.delete(milestones).where(eq(milestones.goalId, goalId));
  const deleted = await db.delete(goals).where(eq(goals.id, goalId)).returning({ id: goals.id });
  return deleted.length > 0;
}

export async function createMilestoneRecord(
  input: CreateMilestoneInput,
  database?: CrebharDatabase
): Promise<Milestone> {
  const title = input.title.trim();
  if (!title) throw new Error('Milestone title khali nahi ho sakta');
  const db = database ?? (await getDb());
  const inserted = await db
    .insert(milestones)
    .values({
      goalId: input.goalId,
      title,
      done: false,
      dueDate: input.dueDate?.trim() ? input.dueDate.trim() : null,
      sortOrder: 0,
    })
    .returning();
  if (!inserted[0]) throw new Error('Milestone save nahi ho paya');
  return mapMilestone(inserted[0]);
}

export async function toggleMilestoneRecord(
  milestoneId: number,
  done: boolean,
  database?: CrebharDatabase
): Promise<Milestone | null> {
  const db = database ?? (await getDb());
  const updated = await db
    .update(milestones)
    .set({ done })
    .where(eq(milestones.id, milestoneId))
    .returning();
  return updated[0] ? mapMilestone(updated[0]) : null;
}

export async function deleteMilestoneRecord(
  milestoneId: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  const deleted = await db
    .delete(milestones)
    .where(eq(milestones.id, milestoneId))
    .returning({ id: milestones.id });
  return deleted.length > 0;
}
