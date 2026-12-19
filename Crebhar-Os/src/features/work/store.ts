import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import {
  createProjectRecord,
  createTimeEntryRecord,
  createWorkLogRecord,
  deleteProjectRecord,
  deleteWorkLogRecord,
  listAllWorkData,
  toggleInvoiceSettledRecord,
  updateProjectRecord,
  updateProjectStatusRecord,
} from './repository';
import type {
  ActiveWorkTimer,
  ProjectStatus,
  WorkLogItem,
  WorkProject,
  WorkTimeEntry,
} from './types';

const ACTIVE_WORK_TIMER_KEY = 'crebhar.work.active_timer_v1';
const STATUS_ORDER: ProjectStatus[] = ['active', 'on_hold', 'done'];

interface WorkState {
  projects: WorkProject[];
  timeEntries: WorkTimeEntry[];
  workLogs: WorkLogItem[];
  activeTimer: ActiveWorkTimer | null;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  addProject: (input: {
    workspaceId: number;
    name: string;
    clientName?: string | null;
    deadline?: string | null;
    billingNote?: string | null;
  }) => Promise<WorkProject>;
  updateProject: (
    id: number,
    patch: { name?: string; clientName?: string | null }
  ) => Promise<void>;
  deleteProject: (id: number) => Promise<void>;
  deleteWorkLog: (id: number) => Promise<void>;
  cycleProjectStatus: (projectId: number) => Promise<void>;
  startWorkTimer: (projectId: number, workspaceId: number) => Promise<void>;
  stopWorkTimer: (note?: string | null) => Promise<WorkTimeEntry | null>;
  addWorkLog: (input: {
    workspaceId: number;
    projectId?: number | null;
    date: string;
    summary: string;
    nextAction?: string | null;
    invoiceDueDate?: string | null;
  }) => Promise<WorkLogItem>;
  toggleInvoiceSettled: (id: number) => Promise<void>;
}

export const useWorkStore = create<WorkState>((set, get) => ({
  projects: [],
  timeEntries: [],
  workLogs: [],
  activeTimer: null,
  hydrated: false,

  hydrate: async () => {
    const [data, rawTimer] = await Promise.all([
      listAllWorkData(),
      AsyncStorage.getItem(ACTIVE_WORK_TIMER_KEY).catch(() => null),
    ]);
    let activeTimer: ActiveWorkTimer | null = null;
    if (rawTimer) {
      try {
        activeTimer = JSON.parse(rawTimer) as ActiveWorkTimer;
      } catch {
        activeTimer = null;
      }
    }
    set({ ...data, activeTimer, hydrated: true });
  },

  addProject: async (input) => {
    const created = await createProjectRecord(input);
    set((s) => ({ projects: [created, ...s.projects] }));
    return created;
  },

  updateProject: async (id, patch) => {
    const upd = await updateProjectRecord(id, patch);
    if (upd) set((s) => ({ projects: s.projects.map((p) => (p.id === id ? upd : p)) }));
  },

  deleteProject: async (id) => {
    const ok = await deleteProjectRecord(id);
    if (ok) {
      set((s) => ({
        projects: s.projects.filter((p) => p.id !== id),
        timeEntries: s.timeEntries.filter((e) => e.projectId !== id),
        activeTimer: s.activeTimer?.projectId === id ? null : s.activeTimer,
      }));
    }
  },

  deleteWorkLog: async (id) => {
    const ok = await deleteWorkLogRecord(id);
    if (ok) set((s) => ({ workLogs: s.workLogs.filter((l) => l.id !== id) }));
  },

  cycleProjectStatus: async (projectId) => {
    const existing = get().projects.find((p) => p.id === projectId);
    if (!existing) return;
    const next = STATUS_ORDER[(STATUS_ORDER.indexOf(existing.status) + 1) % STATUS_ORDER.length]!;
    const upd = await updateProjectStatusRecord(projectId, next);
    if (upd) {
      set((s) => ({ projects: s.projects.map((p) => (p.id === projectId ? upd : p)) }));
    }
  },

  startWorkTimer: async (projectId, workspaceId) => {
    const next: ActiveWorkTimer = {
      projectId,
      workspaceId,
      startedAtIso: new Date().toISOString(),
    };
    await AsyncStorage.setItem(ACTIVE_WORK_TIMER_KEY, JSON.stringify(next)).catch(() => {});
    set({ activeTimer: next });
  },

  stopWorkTimer: async (note) => {
    const timer = get().activeTimer;
    if (!timer) return null;
    const nowIso = new Date().toISOString();
    const mins = Math.max(
      1,
      Math.round((Date.now() - Date.parse(timer.startedAtIso)) / 60000) || 1
    );
    const saved = await createTimeEntryRecord({
      projectId: timer.projectId,
      workspaceId: timer.workspaceId,
      startedAt: timer.startedAtIso,
      endedAt: nowIso,
      durationMinutes: mins,
      note,
    });
    await AsyncStorage.removeItem(ACTIVE_WORK_TIMER_KEY).catch(() => {});
    set((s) => ({ activeTimer: null, timeEntries: [saved, ...s.timeEntries] }));
    return saved;
  },

  addWorkLog: async (input) => {
    const created = await createWorkLogRecord(input);
    set((s) => ({ workLogs: [created, ...s.workLogs] }));
    return created;
  },

  toggleInvoiceSettled: async (id) => {
    const existing = get().workLogs.find((l) => l.id === id);
    if (!existing) return;
    const upd = await toggleInvoiceSettledRecord(id, !existing.invoiceSettled);
    if (upd) {
      set((s) => ({ workLogs: s.workLogs.map((l) => (l.id === id ? upd : l)) }));
    }
  },
}));
