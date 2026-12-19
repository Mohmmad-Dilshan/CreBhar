import { asc, eq } from 'drizzle-orm';

import { agentMessages, getDb, type AgentMessageRowRecord, type CrebharDatabase } from '@/core/db';

import type { AgentMessage, AgentMode, AgentProposedAction } from './types';

function toMode(raw: string): AgentMode {
  return raw === 'llm' ? 'llm' : 'rules';
}

function parseAction(raw: string | null): AgentProposedAction | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AgentProposedAction;
  } catch {
    return null;
  }
}

const mapMsg = (r: AgentMessageRowRecord): AgentMessage => ({
  id: r.id,
  role: r.role === 'user' ? 'user' : 'assistant',
  text: r.text,
  proposedAction: parseAction(r.intentJson ?? null),
  mode: toMode(r.mode),
  createdAt: r.createdAt,
});

export async function listAgentMessagesRecords(
  database?: CrebharDatabase
): Promise<AgentMessage[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(agentMessages).orderBy(asc(agentMessages.id));
  return rows.map(mapMsg);
}

export async function createAgentMessageRecord(
  input: {
    role: 'user' | 'assistant';
    text: string;
    proposedAction?: AgentProposedAction | null;
    mode: AgentMode;
  },
  database?: CrebharDatabase
): Promise<AgentMessage> {
  const db = database ?? (await getDb());
  const ins = await db
    .insert(agentMessages)
    .values({
      role: input.role,
      text: input.text,
      intentJson: input.proposedAction ? JSON.stringify(input.proposedAction) : null,
      mode: input.mode,
      createdAt: new Date().toISOString(),
    })
    .returning();
  if (!ins[0]) throw new Error('Agent message save nahi ho paya');
  return mapMsg(ins[0]);
}

export async function updateAgentMessageActionRecord(
  id: number,
  proposedAction: AgentProposedAction,
  database?: CrebharDatabase
): Promise<void> {
  const db = database ?? (await getDb());
  await db
    .update(agentMessages)
    .set({ intentJson: JSON.stringify(proposedAction) })
    .where(eq(agentMessages.id, id));
}

export async function clearAgentMessagesRecord(database?: CrebharDatabase): Promise<void> {
  const db = database ?? (await getDb());
  await db.delete(agentMessages);
}
