import { create } from 'zustand';

import {
  createTaskRecord,
  deleteTaskRecord,
  listAllTasks,
  restoreTaskRecord,
  setTaskDoneState,
} from './repository';
import type { CreateTaskInput, DayChipChoice, Task } from './types';

interface ToastState {
  message: string;
  undoAvailable: boolean;
}

interface TasksState {
  tasks: Task[];
  hydrated: boolean;
  loading: boolean;
  error: string | null;
  lastDeleted: Task | null;
  toast: ToastState | null;
  addSheetOpen: boolean;
  addSheetDefaultDay: DayChipChoice;

  hydrate: () => Promise<void>;
  addTask: (input: CreateTaskInput) => Promise<Task | null>;
  toggleTaskDone: (taskId: number) => Promise<boolean>;
  deleteTask: (taskId: number) => Promise<void>;
  undoDelete: () => Promise<void>;
  openAddSheet: (defaultDay?: DayChipChoice) => void;
  closeAddSheet: () => void;
  clearToast: () => void;
  clearError: () => void;
}

export const useTasksStore = create<TasksState>((set, get) => ({
  tasks: [],
  hydrated: false,
  loading: false,
  error: null,
  lastDeleted: null,
  toast: null,
  addSheetOpen: false,
  addSheetDefaultDay: 'today',

  hydrate: async () => {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      const items = await listAllTasks();
      set({ tasks: items, hydrated: true, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Tasks load nahi ho paye';
      set({ loading: false, hydrated: true, error: message });
    }
  },

  addTask: async (input) => {
    set({ error: null });
    try {
      const created = await createTaskRecord(input);
      set((state) => ({
        tasks: [...state.tasks, created],
        toast: { message: 'Task add ho gaya', undoAvailable: false },
      }));
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Task save nahi ho paya';
      set({ error: message });
      return null;
    }
  },

  toggleTaskDone: async (taskId) => {
    const existing = get().tasks.find((t) => t.id === taskId);
    if (!existing) return false;

    const nextDone = existing.doneAt === null;
    const optimisticDoneAt = nextDone ? new Date().toISOString() : null;

    set((state) => ({
      tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, doneAt: optimisticDoneAt } : t)),
      toast: {
        message: nextDone ? 'Done. Badhiya!' : 'Wapas pending kar diya',
        undoAvailable: false,
      },
    }));

    try {
      const updated = await setTaskDoneState(taskId, nextDone);
      if (updated) {
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === taskId ? updated : t)),
        }));
      }
      return nextDone;
    } catch (err) {
      // Revert optimistic update on SQLite write error
      const message = err instanceof Error ? err.message : 'Update save nahi hua';
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === taskId ? existing : t)),
        error: message,
      }));
      return !nextDone;
    }
  },

  deleteTask: async (taskId) => {
    const existing = get().tasks.find((t) => t.id === taskId);
    if (!existing) return;

    set((state) => ({
      tasks: state.tasks.filter((t) => t.id !== taskId),
      lastDeleted: existing,
      toast: { message: 'Task delete ho gaya', undoAvailable: true },
    }));

    try {
      await deleteTaskRecord(taskId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Delete fail ho gaya';
      set((state) => ({
        tasks: [...state.tasks, existing],
        lastDeleted: null,
        error: message,
      }));
    }
  },

  undoDelete: async () => {
    const deleted = get().lastDeleted;
    if (!deleted) return;

    set({ lastDeleted: null, toast: null });
    try {
      const restored = await restoreTaskRecord(deleted);
      set((state) => ({
        tasks: [...state.tasks, restored],
        toast: { message: 'Wapas aa gaya', undoAvailable: false },
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Undo fail ho gaya';
      set({ error: message });
    }
  },

  openAddSheet: (defaultDay = 'today') => {
    set({ addSheetOpen: true, addSheetDefaultDay: defaultDay });
  },

  closeAddSheet: () => {
    set({ addSheetOpen: false });
  },

  clearToast: () => {
    set({ toast: null });
  },

  clearError: () => {
    set({ error: null });
  },
}));
