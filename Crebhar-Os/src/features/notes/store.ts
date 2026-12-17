import { create } from 'zustand';

import {
  createNoteRecord,
  deleteNoteRecord,
  listNotesRecords,
  updateNoteRecord,
} from './repository';
import type { CreateNoteInput, NoteItem, UpdateNoteInput } from './types';

interface NotesState {
  notes: NoteItem[];
  hydrated: boolean;

  hydrate: () => Promise<void>;
  addNote: (input: CreateNoteInput) => Promise<NoteItem>;
  updateNote: (noteId: number, patch: UpdateNoteInput) => Promise<void>;
  togglePin: (noteId: number) => Promise<void>;
  deleteNote: (noteId: number) => Promise<void>;
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  hydrated: false,

  hydrate: async () => {
    const list = await listNotesRecords();
    set({ notes: list, hydrated: true });
  },

  addNote: async (input) => {
    const created = await createNoteRecord(input);
    set((s) => ({ notes: [created, ...s.notes] }));
    return created;
  },

  updateNote: async (noteId, patch) => {
    const updated = await updateNoteRecord(noteId, patch);
    if (updated) {
      set((s) => ({ notes: s.notes.map((n) => (n.id === noteId ? updated : n)) }));
    }
  },

  togglePin: async (noteId) => {
    const existing = get().notes.find((n) => n.id === noteId);
    if (!existing) return;
    const updated = await updateNoteRecord(noteId, { pinned: !existing.pinned });
    if (updated) {
      set((s) => ({ notes: s.notes.map((n) => (n.id === noteId ? updated : n)) }));
    }
  },

  deleteNote: async (noteId) => {
    const ok = await deleteNoteRecord(noteId);
    if (ok) {
      set((s) => ({ notes: s.notes.filter((n) => n.id !== noteId) }));
    }
  },
}));
