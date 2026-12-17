import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export type OptionalModuleId =
  | 'money'
  | 'goals'
  | 'ideas'
  | 'notes'
  | 'checklists'
  | 'habits'
  | 'study'
  | 'work'
  | 'travel'
  | 'home'
  | 'agent';

export type ModuleTogglesMap = Record<OptionalModuleId, boolean>;

export const DEFAULT_MODULE_TOGGLES: ModuleTogglesMap = {
  money: true,
  goals: true,
  ideas: true,
  notes: true,
  checklists: true,
  habits: true,
  study: true,
  work: true,
  travel: true,
  home: true,
  agent: true,
};

export const OPTIONAL_MODULE_META: {
  id: OptionalModuleId;
  label: string;
  description: string;
}[] = [
  { id: 'money', label: 'Money & Accounts', description: 'Workspaces ledger, bills, udhaar' },
  { id: 'goals', label: 'Goals & Milestones', description: 'Long-term targets & progress' },
  { id: 'ideas', label: 'Idea Bank', description: 'Scoring & Build/Later/Park' },
  { id: 'notes', label: 'Notes Vault', description: 'Folders, tags, private notes' },
  { id: 'checklists', label: 'Doc Checklists', description: 'Job/KYC/Travel ready packets' },
  { id: 'habits', label: 'Habits & Stats', description: 'Daily streaks & charts' },
  { id: 'study', label: 'Study & Career', description: 'Subjects, exams, certs' },
  { id: 'work', label: 'Work & Projects', description: 'Kanban & time logs' },
  { id: 'travel', label: 'Travel', description: 'Trips, packing, tickets' },
  { id: 'home', label: 'Personal & Home', description: 'Groceries, chores, warranties' },
  { id: 'agent', label: 'Personal Agent', description: 'Offline commands & AI mode' },
];

const MODULE_TOGGLES_KEY = 'crebhar.prefs.module_toggles';

export function sanitizeModuleToggles(raw: unknown): ModuleTogglesMap {
  const next: ModuleTogglesMap = { ...DEFAULT_MODULE_TOGGLES };
  if (raw && typeof raw === 'object') {
    const rec = raw as Record<string, unknown>;
    for (const key of Object.keys(DEFAULT_MODULE_TOGGLES) as OptionalModuleId[]) {
      if (typeof rec[key] === 'boolean') {
        next[key] = rec[key];
      }
    }
  }
  return next;
}

export async function loadModuleToggles(): Promise<ModuleTogglesMap> {
  try {
    const raw = await AsyncStorage.getItem(MODULE_TOGGLES_KEY);
    if (!raw) return { ...DEFAULT_MODULE_TOGGLES };
    return sanitizeModuleToggles(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_MODULE_TOGGLES };
  }
}

export async function saveModuleToggles(toggles: ModuleTogglesMap): Promise<void> {
  try {
    await AsyncStorage.setItem(MODULE_TOGGLES_KEY, JSON.stringify(toggles));
  } catch {
    // Non-fatal storage error
  }
}

interface ModuleTogglesState {
  toggles: ModuleTogglesMap;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setModuleEnabled: (id: OptionalModuleId, enabled: boolean) => Promise<void>;
  resetAll: () => Promise<void>;
}

export const useModuleTogglesStore = create<ModuleTogglesState>((set, get) => ({
  toggles: { ...DEFAULT_MODULE_TOGGLES },
  hydrated: false,

  hydrate: async () => {
    const loaded = await loadModuleToggles();
    set({ toggles: loaded, hydrated: true });
  },

  setModuleEnabled: async (id, enabled) => {
    const next: ModuleTogglesMap = { ...get().toggles, [id]: enabled };
    set({ toggles: next });
    await saveModuleToggles(next);
  },

  resetAll: async () => {
    const reset = { ...DEFAULT_MODULE_TOGGLES };
    set({ toggles: reset });
    await saveModuleToggles(reset);
  },
}));
