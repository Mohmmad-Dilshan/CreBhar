import { create } from 'zustand';

import {
  createCategoryRecord,
  createWorkspaceRecord,
  expandWorkspaceIds,
  seedDefaultWorkspacesIfEmpty,
  setWorkspaceArchivedRecord,
  updateWorkspaceNameRecord,
} from './repository';
import type { CategoryKind, CreateWorkspaceInput, Workspace, WorkspaceCategory } from './types';

interface WorkspacesState {
  workspaces: Workspace[];
  categories: WorkspaceCategory[];
  selectedWorkspaceId: number | null; // null = All
  hydrated: boolean;
  loading: boolean;
  error: string | null;

  hydrate: () => Promise<void>;
  selectWorkspace: (workspaceId: number | null) => void;
  addWorkspace: (input: CreateWorkspaceInput) => Promise<Workspace | null>;
  renameWorkspace: (workspaceId: number, name: string) => Promise<void>;
  archiveWorkspace: (workspaceId: number, archived: boolean) => Promise<void>;
  addCategory: (
    workspaceId: number,
    name: string,
    kind: CategoryKind
  ) => Promise<WorkspaceCategory | null>;
  getExpandedIds: () => number[] | null;
  clearError: () => void;
}

export const useWorkspacesStore = create<WorkspacesState>((set, get) => ({
  workspaces: [],
  categories: [],
  selectedWorkspaceId: null,
  hydrated: false,
  loading: false,
  error: null,

  hydrate: async () => {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      const { workspaces, categories } = await seedDefaultWorkspacesIfEmpty();
      set({ workspaces, categories, hydrated: true, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Workspaces load nahi ho paye';
      set({ loading: false, hydrated: true, error: message });
    }
  },

  selectWorkspace: (workspaceId) => {
    set({ selectedWorkspaceId: workspaceId });
  },

  addWorkspace: async (input) => {
    set({ error: null });
    try {
      const { workspace, categories } = await createWorkspaceRecord(input);
      set((state) => ({
        workspaces: [...state.workspaces, workspace],
        categories: [...state.categories, ...categories],
      }));
      return workspace;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Workspace save nahi hua';
      set({ error: message });
      return null;
    }
  },

  renameWorkspace: async (workspaceId, name) => {
    const updated = await updateWorkspaceNameRecord(workspaceId, name);
    if (updated) {
      set((state) => ({
        workspaces: state.workspaces.map((w) => (w.id === workspaceId ? updated : w)),
      }));
    }
  },

  archiveWorkspace: async (workspaceId, archived) => {
    const updated = await setWorkspaceArchivedRecord(workspaceId, archived);
    if (updated) {
      set((state) => ({
        workspaces: state.workspaces.map((w) => (w.id === workspaceId ? updated : w)),
        selectedWorkspaceId:
          archived && state.selectedWorkspaceId === workspaceId ? null : state.selectedWorkspaceId,
      }));
    }
  },

  addCategory: async (workspaceId, name, kind) => {
    try {
      const created = await createCategoryRecord(workspaceId, name, kind);
      set((state) => ({ categories: [...state.categories, created] }));
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Category add fail';
      set({ error: message });
      return null;
    }
  },

  getExpandedIds: () => expandWorkspaceIds(get().selectedWorkspaceId, get().workspaces),

  clearError: () => set({ error: null }),
}));
