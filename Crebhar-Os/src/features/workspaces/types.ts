export type WorkspaceKind = 'personal' | 'office' | 'startup' | 'affiliate' | 'group';

export type CategoryKind = 'expense' | 'income' | 'task';

export interface Workspace {
  id: number;
  name: string;
  kind: WorkspaceKind;
  parentId: number | null;
  color: string;
  icon: string;
  sortOrder: number;
  archived: boolean;
  createdAt: string;
}

export interface WorkspaceCategory {
  id: number;
  workspaceId: number;
  name: string;
  kind: CategoryKind;
  icon: string;
  sortOrder: number;
}

export interface CreateWorkspaceInput {
  name: string;
  kind: WorkspaceKind;
  parentId?: number | null;
  color?: string;
  icon?: string;
}
