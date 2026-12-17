import { desc, eq } from 'drizzle-orm';

import { getDb, ideas, type CrebharDatabase, type IdeaRowRecord } from '@/core/db';

import { computeIdeaScore } from './scoring';
import type { CreateIdeaInput, Idea, IdeaStatus, IdeaVerdict } from './types';

function toVerdict(raw: string): IdeaVerdict {
  if (raw === 'build_now' || raw === 'park') return raw;
  return 'later';
}

function toVerdictOrNull(raw: string | null): IdeaVerdict | null {
  if (raw === 'build_now' || raw === 'later' || raw === 'park') return raw;
  return null;
}

function toStatus(raw: string): IdeaStatus {
  if (raw === 'shortlisted' || raw === 'building' || raw === 'parked') return raw;
  return 'raw';
}

function mapIdea(row: IdeaRowRecord): Idea {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    title: row.title,
    problem: row.problem ?? null,
    audience: row.audience ?? null,
    impact: row.impact,
    effort: row.effort,
    cost: row.cost,
    speed: row.speed,
    fit: row.fit,
    score: row.score,
    verdict: toVerdict(row.verdict),
    verdictOverride: toVerdictOrNull(row.verdictOverride),
    notes: row.notes ?? null,
    status: toStatus(row.status),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listIdeasRecords(database?: CrebharDatabase): Promise<Idea[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(ideas).orderBy(desc(ideas.score), desc(ideas.id));
  return rows.map(mapIdea);
}

export async function createIdeaRecord(
  input: CreateIdeaInput,
  database?: CrebharDatabase
): Promise<Idea> {
  const title = input.title.trim();
  if (!title) throw new Error('Idea title khali nahi ho sakta');
  if (!Number.isInteger(input.workspaceId) || input.workspaceId <= 0) {
    throw new Error('Idea ke liye workspace chuno');
  }

  const computed = computeIdeaScore(input);
  const nowIso = new Date().toISOString();
  const db = database ?? (await getDb());
  const inserted = await db
    .insert(ideas)
    .values({
      workspaceId: input.workspaceId,
      title,
      problem: input.problem?.trim() ? input.problem.trim() : null,
      audience: input.audience?.trim() ? input.audience.trim() : null,
      impact: computed.impact,
      effort: computed.effort,
      cost: computed.cost,
      speed: computed.speed,
      fit: computed.fit,
      score: computed.score,
      verdict: computed.verdict,
      verdictOverride: input.verdictOverride ?? null,
      notes: input.notes?.trim() ? input.notes.trim() : null,
      status: 'raw',
      createdAt: nowIso,
      updatedAt: nowIso,
    })
    .returning();

  if (!inserted[0]) throw new Error('Idea save nahi ho paya');
  return mapIdea(inserted[0]);
}

export async function updateIdeaRecord(
  ideaId: number,
  patch: { verdictOverride?: IdeaVerdict | null; status?: IdeaStatus },
  database?: CrebharDatabase
): Promise<Idea | null> {
  const db = database ?? (await getDb());
  const nowIso = new Date().toISOString();
  const updated = await db
    .update(ideas)
    .set({
      ...(patch.verdictOverride !== undefined ? { verdictOverride: patch.verdictOverride } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      updatedAt: nowIso,
    })
    .where(eq(ideas.id, ideaId))
    .returning();
  return updated[0] ? mapIdea(updated[0]) : null;
}

export async function deleteIdeaRecord(
  ideaId: number,
  database?: CrebharDatabase
): Promise<boolean> {
  const db = database ?? (await getDb());
  const deleted = await db.delete(ideas).where(eq(ideas.id, ideaId)).returning({ id: ideas.id });
  return deleted.length > 0;
}
