export type HomeItemKind = 'grocery' | 'chore' | 'maintenance' | 'warranty';

export interface HomeItem {
  id: number;
  workspaceId: number;
  kind: HomeItemKind;
  title: string;
  quantityOrCadence: string | null;
  dueDate: string | null;
  done: boolean;
  documentId: number | null;
  notes: string | null;
  createdAt: string;
}

export interface CreateHomeItemInput {
  workspaceId: number;
  kind: HomeItemKind;
  title: string;
  quantityOrCadence?: string | null;
  dueDate?: string | null;
  documentId?: number | null;
  notes?: string | null;
}
