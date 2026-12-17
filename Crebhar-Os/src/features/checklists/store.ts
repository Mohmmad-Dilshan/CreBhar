import { create } from 'zustand';

import {
  addChecklistItemRecord,
  createChecklistWithItemsRecord,
  deleteChecklistItemRecord,
  deleteChecklistRecord,
  listChecklistItemsRecords,
  listChecklistsRecords,
  updateChecklistItemRecord,
} from './repository';
import type { Checklist, ChecklistItem, ChecklistTemplateKind } from './types';

interface ChecklistsState {
  checklists: Checklist[];
  items: ChecklistItem[];
  hydrated: boolean;

  hydrate: () => Promise<void>;
  createChecklist: (params: {
    workspaceId: number;
    title: string;
    templateKind: ChecklistTemplateKind;
    initialItems: readonly string[];
  }) => Promise<Checklist>;
  addItem: (checklistId: number, title: string) => Promise<ChecklistItem>;
  toggleItemDone: (itemId: number) => Promise<void>;
  linkDocument: (itemId: number, documentId: number | null) => Promise<void>;
  deleteItem: (itemId: number) => Promise<void>;
  deleteChecklist: (checklistId: number) => Promise<void>;
}

export const useChecklistsStore = create<ChecklistsState>((set, get) => ({
  checklists: [],
  items: [],
  hydrated: false,

  hydrate: async () => {
    const [lists, allItems] = await Promise.all([
      listChecklistsRecords(),
      listChecklistItemsRecords(),
    ]);
    set({ checklists: lists, items: allItems, hydrated: true });
  },

  createChecklist: async (params) => {
    const { checklist, items } = await createChecklistWithItemsRecord(params);
    set((s) => ({
      checklists: [checklist, ...s.checklists],
      items: [...s.items, ...items],
    }));
    return checklist;
  },

  addItem: async (checklistId, title) => {
    const item = await addChecklistItemRecord(checklistId, title);
    set((s) => ({ items: [...s.items, item] }));
    return item;
  },

  toggleItemDone: async (itemId) => {
    const existing = get().items.find((i) => i.id === itemId);
    if (!existing) return;
    const updated = await updateChecklistItemRecord(itemId, { done: !existing.done });
    if (updated) {
      set((s) => ({ items: s.items.map((i) => (i.id === itemId ? updated : i)) }));
    }
  },

  linkDocument: async (itemId, documentId) => {
    const updated = await updateChecklistItemRecord(itemId, { documentId });
    if (updated) {
      set((s) => ({ items: s.items.map((i) => (i.id === itemId ? updated : i)) }));
    }
  },

  deleteItem: async (itemId) => {
    const ok = await deleteChecklistItemRecord(itemId);
    if (ok) {
      set((s) => ({ items: s.items.filter((i) => i.id !== itemId) }));
    }
  },

  deleteChecklist: async (checklistId) => {
    const ok = await deleteChecklistRecord(checklistId);
    if (ok) {
      set((s) => ({
        checklists: s.checklists.filter((c) => c.id !== checklistId),
        items: s.items.filter((i) => i.checklistId !== checklistId),
      }));
    }
  },
}));
