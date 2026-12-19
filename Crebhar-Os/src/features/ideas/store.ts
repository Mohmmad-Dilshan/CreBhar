import { create } from 'zustand';

import {
  createIdeaRecord,
  deleteIdeaRecord,
  listIdeasRecords,
  updateIdeaRecord,
} from './repository';
import type { CreateIdeaInput, Idea, IdeaStatus, IdeaVerdict } from './types';

interface IdeasState {
  ideas: Idea[];
  hydrated: boolean;

  hydrate: () => Promise<void>;
  addIdea: (input: CreateIdeaInput) => Promise<Idea>;
  updateIdea: (
    ideaId: number,
    patch: {
      title?: string;
      problem?: string | null;
      audience?: string | null;
      impact?: number;
      effort?: number;
      cost?: number;
      speed?: number;
      fit?: number;
    }
  ) => Promise<void>;
  setVerdictOverride: (ideaId: number, verdict: IdeaVerdict | null) => Promise<void>;
  setIdeaStatus: (ideaId: number, status: IdeaStatus) => Promise<void>;
  deleteIdea: (ideaId: number) => Promise<void>;
}

export const useIdeasStore = create<IdeasState>((set) => ({
  ideas: [],
  hydrated: false,

  hydrate: async () => {
    const list = await listIdeasRecords();
    set({ ideas: list, hydrated: true });
  },

  addIdea: async (input) => {
    const created = await createIdeaRecord(input);
    set((s) => ({
      ideas: [created, ...s.ideas].sort((a, b) => b.score - a.score || b.id - a.id),
    }));
    return created;
  },

  updateIdea: async (ideaId, patch) => {
    const updated = await updateIdeaRecord(ideaId, patch);
    if (updated) {
      set((s) => ({
        ideas: s.ideas
          .map((i) => (i.id === ideaId ? updated : i))
          .sort((a, b) => b.score - a.score || b.id - a.id),
      }));
    }
  },

  setVerdictOverride: async (ideaId, verdict) => {
    const updated = await updateIdeaRecord(ideaId, { verdictOverride: verdict });
    if (updated) {
      set((s) => ({ ideas: s.ideas.map((i) => (i.id === ideaId ? updated : i)) }));
    }
  },

  setIdeaStatus: async (ideaId, status) => {
    const updated = await updateIdeaRecord(ideaId, { status });
    if (updated) {
      set((s) => ({ ideas: s.ideas.map((i) => (i.id === ideaId ? updated : i)) }));
    }
  },

  deleteIdea: async (ideaId) => {
    const ok = await deleteIdeaRecord(ideaId);
    if (ok) {
      set((s) => ({ ideas: s.ideas.filter((i) => i.id !== ideaId) }));
    }
  },
}));
