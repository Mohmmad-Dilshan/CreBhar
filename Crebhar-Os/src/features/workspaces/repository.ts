import { asc, eq } from 'drizzle-orm';

import {
  categories,
  getDb,
  workspaces,
  type CategoryRowRecord,
  type CrebharDatabase,
  type WorkspaceRowRecord,
} from '@/core/db';

import type {
  CategoryKind,
  CreateWorkspaceInput,
  Workspace,
  WorkspaceCategory,
  WorkspaceKind,
} from './types';

function toWorkspaceKind(raw: string): WorkspaceKind {
  if (
    raw === 'personal' ||
    raw === 'office' ||
    raw === 'startup' ||
    raw === 'affiliate' ||
    raw === 'group'
  ) {
    return raw;
  }
  return 'personal';
}

function toCategoryKind(raw: string): CategoryKind {
  if (raw === 'income' || raw === 'task') return raw;
  return 'expense';
}

function mapWorkspace(row: WorkspaceRowRecord): Workspace {
  return {
    id: row.id,
    name: row.name,
    kind: toWorkspaceKind(row.kind),
    parentId: row.parentId ?? null,
    color: row.color,
    icon: row.icon,
    sortOrder: row.sortOrder,
    archived: Boolean(row.archived),
    createdAt: row.createdAt,
  };
}

function mapCategory(row: CategoryRowRecord): WorkspaceCategory {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    kind: toCategoryKind(row.kind),
    icon: row.icon,
    sortOrder: row.sortOrder,
  };
}

export function getDefaultCategoriesForKind(
  kind: WorkspaceKind
): { name: string; kind: CategoryKind; icon: string }[] {
  if (kind === 'office' || kind === 'group') {
    return [
      { name: 'Travel / Petrol', kind: 'expense', icon: 'car' },
      { name: 'Office Supplies', kind: 'expense', icon: 'package' },
      { name: 'Client Lunch', kind: 'expense', icon: 'utensils' },
      { name: 'Salary / Payout', kind: 'income', icon: 'wallet' },
      { name: 'Reimbursement', kind: 'income', icon: 'refresh' },
      { name: 'Meetings', kind: 'task', icon: 'users' },
      { name: 'Deliverables', kind: 'task', icon: 'check-square' },
    ];
  }
  if (kind === 'startup' || kind === 'affiliate') {
    return [
      { name: 'Tools & Hosting', kind: 'expense', icon: 'server' },
      { name: 'Marketing / Ads', kind: 'expense', icon: 'megaphone' },
      { name: 'Contractors', kind: 'expense', icon: 'users' },
      { name: 'Revenue / Commission', kind: 'income', icon: 'trending-up' },
      { name: 'Product / Build', kind: 'task', icon: 'code' },
      { name: 'Content & Growth', kind: 'task', icon: 'sparkles' },
    ];
  }
  return [
    { name: 'Khana', kind: 'expense', icon: 'utensils' },
    { name: 'Travel', kind: 'expense', icon: 'car' },
    { name: 'Bills', kind: 'expense', icon: 'receipt' },
    { name: 'Shopping', kind: 'expense', icon: 'shopping-bag' },
    { name: 'Health', kind: 'expense', icon: 'heart' },
    { name: 'Salary / Bonus', kind: 'income', icon: 'wallet' },
    { name: 'Daily Routine', kind: 'task', icon: 'sun' },
    { name: 'Errands', kind: 'task', icon: 'list' },
  ];
}

export async function seedDefaultWorkspacesIfEmpty(
  database?: CrebharDatabase
): Promise<{ workspaces: Workspace[]; categories: WorkspaceCategory[] }> {
  const db = database ?? (await getDb());
  const existing = await db
    .select()
    .from(workspaces)
    .orderBy(asc(workspaces.sortOrder), asc(workspaces.id));

  if (existing.length > 0) {
    const cats = await db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.id));
    return {
      workspaces: existing.map(mapWorkspace),
      categories: cats.map(mapCategory),
    };
  }

  const nowIso = new Date().toISOString();
  const seeds: {
    name: string;
    kind: WorkspaceKind;
    color: string;
    icon: string;
    sortOrder: number;
    children?: string[];
  }[] = [
    { name: 'Personal', kind: 'personal', color: '#5B4BFF', icon: 'user', sortOrder: 0 },
    { name: 'Office', kind: 'office', color: '#2EC4A0', icon: 'briefcase', sortOrder: 1 },
    {
      name: 'Client Ops',
      kind: 'group',
      color: '#0EA5E9',
      icon: 'layers',
      sortOrder: 2,
      children: ['Portal A', 'Portal B'],
    },
    { name: 'Startup', kind: 'startup', color: '#FF9F1C', icon: 'rocket', sortOrder: 3 },
    { name: 'Affiliate', kind: 'affiliate', color: '#EC4899', icon: 'sparkles', sortOrder: 4 },
  ];

  for (const seed of seeds) {
    const inserted = await db
      .insert(workspaces)
      .values({
        name: seed.name,
        kind: seed.kind,
        parentId: null,
        color: seed.color,
        icon: seed.icon,
        sortOrder: seed.sortOrder,
        archived: false,
        createdAt: nowIso,
      })
      .returning();

    const parent = inserted[0];
    if (!parent) continue;

    const defaults = getDefaultCategoriesForKind(seed.kind);
    for (let i = 0; i < defaults.length; i += 1) {
      const cat = defaults[i];
      if (!cat) continue;
      await db.insert(categories).values({
        workspaceId: parent.id,
        name: cat.name,
        kind: cat.kind,
        icon: cat.icon,
        sortOrder: i,
      });
    }

    if (seed.children) {
      for (let cIdx = 0; cIdx < seed.children.length; cIdx += 1) {
        const childName = seed.children[cIdx];
        if (!childName) continue;
        const childInserted = await db
          .insert(workspaces)
          .values({
            name: childName,
            kind: 'office',
            parentId: parent.id,
            color: seed.color,
            icon: 'folder',
            sortOrder: cIdx,
            archived: false,
            createdAt: nowIso,
          })
          .returning();
        const child = childInserted[0];
        if (!child) continue;
        const childCats = getDefaultCategoriesForKind('office');
        for (let i = 0; i < childCats.length; i += 1) {
          const cat = childCats[i];
          if (!cat) continue;
          await db.insert(categories).values({
            workspaceId: child.id,
            name: cat.name,
            kind: cat.kind,
            icon: cat.icon,
            sortOrder: i,
          });
        }
      }
    }
  }

  const [wsRows, catRows] = await Promise.all([
    db.select().from(workspaces).orderBy(asc(workspaces.sortOrder), asc(workspaces.id)),
    db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id)),
  ]);

  return {
    workspaces: wsRows.map(mapWorkspace),
    categories: catRows.map(mapCategory),
  };
}

export async function createWorkspaceRecord(
  input: CreateWorkspaceInput,
  database?: CrebharDatabase
): Promise<{ workspace: Workspace; categories: WorkspaceCategory[] }> {
  const cleanName = input.name.trim();
  if (!cleanName) {
    throw new Error('Workspace ka naam likho');
  }
  const db = database ?? (await getDb());
  const nowIso = new Date().toISOString();

  const inserted = await db
    .insert(workspaces)
    .values({
      name: cleanName,
      kind: input.kind,
      parentId: input.parentId ?? null,
      color: input.color ?? '#5B4BFF',
      icon: input.icon ?? 'briefcase',
      sortOrder: 50,
      archived: false,
      createdAt: nowIso,
    })
    .returning();

  const wsRow = inserted[0];
  if (!wsRow) {
    throw new Error('Workspace save nahi ho paya');
  }

  const defaultCats = getDefaultCategoriesForKind(input.kind);
  const createdCats: WorkspaceCategory[] = [];
  for (let i = 0; i < defaultCats.length; i += 1) {
    const c = defaultCats[i];
    if (!c) continue;
    const cIns = await db
      .insert(categories)
      .values({
        workspaceId: wsRow.id,
        name: c.name,
        kind: c.kind,
        icon: c.icon,
        sortOrder: i,
      })
      .returning();
    if (cIns[0]) createdCats.push(mapCategory(cIns[0]));
  }

  return {
    workspace: mapWorkspace(wsRow),
    categories: createdCats,
  };
}

export async function updateWorkspaceNameRecord(
  workspaceId: number,
  name: string,
  database?: CrebharDatabase
): Promise<Workspace | null> {
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Workspace naam khali nahi ho sakta');
  const db = database ?? (await getDb());
  const updated = await db
    .update(workspaces)
    .set({ name: cleanName })
    .where(eq(workspaces.id, workspaceId))
    .returning();
  return updated[0] ? mapWorkspace(updated[0]) : null;
}

export async function setWorkspaceArchivedRecord(
  workspaceId: number,
  archived: boolean,
  database?: CrebharDatabase
): Promise<Workspace | null> {
  const db = database ?? (await getDb());
  const updated = await db
    .update(workspaces)
    .set({ archived })
    .where(eq(workspaces.id, workspaceId))
    .returning();
  return updated[0] ? mapWorkspace(updated[0]) : null;
}

export async function createCategoryRecord(
  workspaceId: number,
  name: string,
  kind: CategoryKind,
  database?: CrebharDatabase
): Promise<WorkspaceCategory> {
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Category naam likho');
  const db = database ?? (await getDb());
  const inserted = await db
    .insert(categories)
    .values({
      workspaceId,
      name: cleanName,
      kind,
      icon: 'tag',
      sortOrder: 99,
    })
    .returning();
  if (!inserted[0]) throw new Error('Category save nahi ho payi');
  return mapCategory(inserted[0]);
}

/**
 * Resolves a selected workspace into all matching workspace IDs (if a 'group' workspace
 * is chosen, its child sub-workspaces are included; null returns null meaning 'All').
 */
export function expandWorkspaceIds(
  selectedWorkspaceId: number | null,
  allWorkspaces: readonly Workspace[]
): number[] | null {
  if (selectedWorkspaceId === null) return null;
  const children = allWorkspaces
    .filter((w) => !w.archived && w.parentId === selectedWorkspaceId)
    .map((w) => w.id);
  return [selectedWorkspaceId, ...children];
}
