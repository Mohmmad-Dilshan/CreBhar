import { create } from 'zustand';

import {
  createHomeItemRecord,
  deleteHomeItemRecord,
  listHomeItemsRecords,
  updateHomeItemRecord,
} from './repository';
import type { CreateHomeItemInput, HomeItem } from './types';

interface HomeState {
  items: HomeItem[];
  hydrated: boolean;

  hydrate: () => Promise<void>;
  addItem: (input: CreateHomeItemInput) => Promise<HomeItem>;
  updateItem: (
    id: number,
    patch: { title?: string; quantityOrCadence?: string | null; dueDate?: string | null }
  ) => Promise<void>;
  toggleDone: (id: number) => Promise<void>;
  linkDocument: (id: number, documentId: number | null) => Promise<void>;
  deleteItem: (id: number) => Promise<void>;
}

export const useHomeStore = create<HomeState>((set, get) => ({
  items: [],
  hydrated: false,

  hydrate: async () => {
    const list = await listHomeItemsRecords();
    set({ items: list, hydrated: true });
  },

  addItem: async (input) => {
    const created = await createHomeItemRecord(input);
    set((s) => ({ items: [created, ...s.items] }));
    return created;
  },

  updateItem: async (id, patch) => {
    const upd = await updateHomeItemRecord(id, patch);
    if (upd) set((s) => ({ items: s.items.map((i) => (i.id === id ? upd : i)) }));
  },

  toggleDone: async (id) => {
    const existing = get().items.find((i) => i.id === id);
    if (!existing) return;
    const upd = await updateHomeItemRecord(id, { done: !existing.done });
    if (upd) {
      set((s) => ({ items: s.items.map((i) => (i.id === id ? upd : i)) }));
    }
  },

  linkDocument: async (id, documentId) => {
    const upd = await updateHomeItemRecord(id, { documentId });
    if (upd) {
      set((s) => ({ items: s.items.map((i) => (i.id === id ? upd : i)) }));
    }
  },

  deleteItem: async (id) => {
    const ok = await deleteHomeItemRecord(id);
    if (ok) {
      set((s) => ({ items: s.items.filter((i) => i.id !== id) }));
    }
  },
}));
