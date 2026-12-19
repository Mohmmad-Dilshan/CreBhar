import { create } from 'zustand';

import {
  cancelTaskAlarm,
  rescheduleAllTaskAlarms,
  scheduleTaskAlarm,
  SNOOZE_MINUTES_DEFAULT,
} from '@/core/notifications';
import {
  deriveRoutineBlockKey,
  extractTimeFromIso,
  formatLocalIsoFromDate,
} from '@/core/utils/date';

import { computeNextRepeatDueAt } from './repeat';
import {
  createTaskRecord,
  deleteTaskRecord,
  listAllTasks,
  restoreTaskRecord,
  setTaskDoneState,
  updateTaskAlarmFields,
  updateTaskNotifId,
  updateTaskRecord,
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
  editingTask: Task | null;
  sheetSession: number;

  hydrate: () => Promise<void>;
  addTask: (input: CreateTaskInput) => Promise<Task | null>;
  updateTask: (taskId: number, input: CreateTaskInput) => Promise<Task | null>;
  toggleTaskDone: (taskId: number) => Promise<boolean>;
  toggleTaskAlarm: (taskId: number) => Promise<boolean>;
  snoozeTask: (taskId: number, minutes?: number) => Promise<Task | null>;
  rescheduleAlarms: () => Promise<number>;
  deleteTask: (taskId: number) => Promise<void>;
  undoDelete: () => Promise<void>;
  openAddSheet: (defaultDay?: DayChipChoice) => void;
  openEditSheet: (task: Task) => void;
  closeAddSheet: () => void;
  showToast: (message: string) => void;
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
  editingTask: null,
  sheetSession: 0,

  hydrate: async () => {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      const items = await listAllTasks();
      set({ tasks: items, hydrated: true, loading: false });

      await rescheduleAllTaskAlarms(items, async (id, nextNotifId) => {
        const updated = await updateTaskNotifId(id, nextNotifId);
        if (updated) {
          set((state) => ({
            tasks: state.tasks.map((t) => (t.id === id ? updated : t)),
          }));
        }
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Tasks load nahi ho paye';
      set({ loading: false, hydrated: true, error: message });
    }
  },

  addTask: async (input) => {
    set({ error: null });
    try {
      let created = await createTaskRecord(input);
      if (created.alarmOn && created.dueAt) {
        try {
          const notifId = await scheduleTaskAlarm(created);
          if (notifId) {
            const synced = await updateTaskNotifId(created.id, notifId);
            if (synced) created = synced;
          }
        } catch {
          // Alarm scheduling must never fail task creation
        }
      }

      set((state) => ({
        tasks: [...state.tasks, created],
        toast: {
          message: created.alarmOn && created.notifId ? 'Task + Alarm set' : 'Task add ho gaya',
          undoAvailable: false,
        },
      }));
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Task save nahi ho paya';
      set({ error: message });
      return null;
    }
  },

  updateTask: async (taskId, input) => {
    const existing = get().tasks.find((t) => t.id === taskId);
    if (!existing) return null;

    set({ error: null });
    try {
      await cancelTaskAlarm(existing.notifId);
      let updated = await updateTaskRecord(taskId, input, null);
      if (!updated) return null;

      if (updated.alarmOn && updated.dueAt && updated.doneAt === null) {
        try {
          const nextNotifId = await scheduleTaskAlarm(updated);
          if (nextNotifId) {
            updated = (await updateTaskNotifId(taskId, nextNotifId)) ?? updated;
          }
        } catch {
          // Keep saved task changes even if alarm scheduling fails
        }
      }

      const finalTask = updated;
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === taskId ? finalTask : t)),
        toast: { message: 'Task update ho gaya', undoAvailable: false },
      }));
      return finalTask;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Task update nahi ho paya';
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
      tasks: state.tasks.map((t) =>
        t.id === taskId
          ? { ...t, doneAt: optimisticDoneAt, notifId: nextDone ? null : t.notifId }
          : t
      ),
      toast: {
        message: nextDone ? 'Done. Badhiya!' : 'Wapas pending kar diya',
        undoAvailable: false,
      },
    }));

    try {
      let updated = await setTaskDoneState(taskId, nextDone);
      if (nextDone) {
        await cancelTaskAlarm(existing.notifId);
        if (existing.notifId) {
          updated = (await updateTaskNotifId(taskId, null)) ?? updated;
        }
      } else if (updated && updated.alarmOn && updated.dueAt) {
        try {
          const notifId = await scheduleTaskAlarm(updated);
          if (notifId) {
            updated = (await updateTaskNotifId(taskId, notifId)) ?? updated;
          }
        } catch {
          // Ignore alarm failure during undo-done
        }
      }

      if (updated) {
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === taskId ? updated : t)),
        }));
      }

      // Spawn next occurrence when completing a repeating task (old stays in done history)
      if (nextDone && existing.repeatRule) {
        const nextDueAt = computeNextRepeatDueAt(existing.dueAt, existing.repeatRule);
        if (nextDueAt) {
          const alreadyExists = get().tasks.some(
            (t) =>
              t.doneAt === null &&
              t.title === existing.title &&
              t.dueAt === nextDueAt &&
              t.repeatRule === existing.repeatRule
          );

          if (!alreadyExists) {
            let spawned = await createTaskRecord({
              title: existing.title,
              notes: existing.notes,
              dayChoice: 'custom',
              explicitDueAt: nextDueAt,
              timeHHMM: extractTimeFromIso(nextDueAt) ?? '09:00',
              priority: existing.priority,
              repeatRule: existing.repeatRule,
              alarmOn: existing.alarmOn,
              workspaceId: existing.workspaceId,
              categoryId: existing.categoryId,
              projectId: existing.projectId,
              tripId: existing.tripId,
              subjectId: existing.subjectId,
              goalId: existing.goalId,
              module: existing.module,
            });
            if (spawned.alarmOn && spawned.dueAt) {
              try {
                const notifId = await scheduleTaskAlarm(spawned);
                if (notifId) {
                  spawned = (await updateTaskNotifId(spawned.id, notifId)) ?? spawned;
                }
              } catch {
                // Keep repeated task even if alarm scheduling fails
              }
            }
            set((state) => ({
              tasks: [...state.tasks, spawned],
              toast: {
                message: 'Done! Agla repeat schedule ho gaya',
                undoAvailable: false,
              },
            }));
          }
        }
      }

      return nextDone;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Update save nahi hua';
      set((state) => ({
        tasks: state.tasks.map((t) => (t.id === taskId ? existing : t)),
        error: message,
      }));
      return !nextDone;
    }
  },

  toggleTaskAlarm: async (taskId) => {
    const existing = get().tasks.find((t) => t.id === taskId);
    if (!existing) return false;
    if (!existing.dueAt) {
      set({
        toast: { message: 'Alarm ke liye task me date/time zaroori hai', undoAvailable: false },
      });
      return false;
    }

    const nextAlarmOn = !existing.alarmOn;
    let nextNotifId: string | null = null;

    try {
      if (nextAlarmOn && existing.doneAt === null) {
        nextNotifId = await scheduleTaskAlarm({ ...existing, alarmOn: true });
      } else {
        await cancelTaskAlarm(existing.notifId);
      }

      const updated = await updateTaskAlarmFields(taskId, {
        alarmOn: nextAlarmOn,
        notifId: nextNotifId,
      });

      if (updated) {
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === taskId ? updated : t)),
          toast: {
            message: nextAlarmOn ? 'Alarm ON ho gaya' : 'Alarm band kar diya',
            undoAvailable: false,
          },
        }));
      }
      return nextAlarmOn;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Alarm toggle fail ho gaya';
      set({ error: message });
      return existing.alarmOn;
    }
  },

  snoozeTask: async (taskId, minutes = SNOOZE_MINUTES_DEFAULT) => {
    const existing = get().tasks.find((t) => t.id === taskId);
    if (!existing) return null;

    const snoozeDate = new Date(Date.now() + minutes * 60 * 1000);
    const nextDueAt = formatLocalIsoFromDate(snoozeDate);
    const nextBlock = deriveRoutineBlockKey(extractTimeFromIso(nextDueAt));

    try {
      await cancelTaskAlarm(existing.notifId);
      let nextNotifId: string | null = null;
      try {
        nextNotifId = await scheduleTaskAlarm({
          ...existing,
          dueAt: nextDueAt,
          alarmOn: true,
          doneAt: null,
        });
      } catch {
        nextNotifId = null;
      }

      const updated = await updateTaskAlarmFields(taskId, {
        alarmOn: true,
        notifId: nextNotifId,
        dueAt: nextDueAt,
        block: nextBlock,
      });

      if (updated) {
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === taskId ? updated : t)),
          toast: {
            message: `${minutes} min baad dobara yaad dilayenge`,
            undoAvailable: false,
          },
        }));
      }
      return updated;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Snooze set nahi ho paya';
      set({ error: message });
      return null;
    }
  },

  rescheduleAlarms: async () => {
    const current = get().tasks;
    const count = await rescheduleAllTaskAlarms(current, async (id, nextNotifId) => {
      const updated = await updateTaskNotifId(id, nextNotifId);
      if (updated) {
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === id ? updated : t)),
        }));
      }
    });
    set({
      toast: { message: `${count} alarms reschedule ho gaye`, undoAvailable: false },
    });
    return count;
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
      await cancelTaskAlarm(existing.notifId);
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
      let restored = await restoreTaskRecord({ ...deleted, notifId: null });
      if (restored.alarmOn && restored.doneAt === null && restored.dueAt) {
        try {
          const nextId = await scheduleTaskAlarm(restored);
          if (nextId) {
            restored = (await updateTaskNotifId(restored.id, nextId)) ?? restored;
          }
        } catch {
          // Restore task even if alarm scheduling fails
        }
      }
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
    set((state) => ({
      addSheetOpen: true,
      addSheetDefaultDay: defaultDay,
      editingTask: null,
      sheetSession: state.sheetSession + 1,
    }));
  },

  openEditSheet: (task) => {
    set((state) => ({
      addSheetOpen: true,
      editingTask: task,
      sheetSession: state.sheetSession + 1,
    }));
  },

  closeAddSheet: () => {
    set({ addSheetOpen: false, editingTask: null });
  },

  showToast: (message) => {
    set({ toast: { message, undoAvailable: false } });
  },

  clearToast: () => {
    set({ toast: null });
  },

  clearError: () => {
    set({ error: null });
  },
}));
