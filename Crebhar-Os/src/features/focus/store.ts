import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { cancelNotificationById, scheduleOneShotReminderNotification } from '@/core/notifications';

import { createFocusSessionRecord, listFocusSessionsRecords } from './repository';
import type { FocusMode, FocusSession, PersistedFocusTimer } from './types';

const ACTIVE_FOCUS_KEY = 'crebhar.focus.active_timer_v1';

interface FocusState {
  sessions: FocusSession[];
  activeTimer: PersistedFocusTimer | null;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  startTimer: (params: {
    mode: FocusMode;
    minutes: number;
    workspaceId: number;
    taskId?: number | null;
    subjectId?: number | null;
  }) => Promise<void>;
  completeActiveTimer: () => Promise<FocusSession | null>;
  cancelActiveTimer: () => Promise<void>;
}

async function savePersistedTimer(timer: PersistedFocusTimer | null): Promise<void> {
  try {
    if (!timer) {
      await AsyncStorage.removeItem(ACTIVE_FOCUS_KEY);
    } else {
      await AsyncStorage.setItem(ACTIVE_FOCUS_KEY, JSON.stringify(timer));
    }
  } catch {
    // Non-fatal
  }
}

export const useFocusStore = create<FocusState>((set, get) => ({
  sessions: [],
  activeTimer: null,
  hydrated: false,

  hydrate: async () => {
    const [sessionsList, rawTimer] = await Promise.all([
      listFocusSessionsRecords(),
      AsyncStorage.getItem(ACTIVE_FOCUS_KEY).catch(() => null),
    ]);
    let activeTimer: PersistedFocusTimer | null = null;
    if (rawTimer) {
      try {
        activeTimer = JSON.parse(rawTimer) as PersistedFocusTimer;
      } catch {
        activeTimer = null;
      }
    }
    set({ sessions: sessionsList, activeTimer, hydrated: true });
  },

  startTimer: async (params) => {
    const prev = get().activeTimer;
    if (prev?.notifId) {
      await cancelNotificationById(prev.notifId);
    }

    const minutes = Math.max(1, Math.min(180, Math.round(params.minutes)));
    const nowMs = Date.now();
    const endsAtMs = nowMs + minutes * 60 * 1000;
    const triggerDate = new Date(endsAtMs);

    const notifId = await scheduleOneShotReminderNotification({
      title: 'Focus Session Complete!',
      body: `${minutes} minute deep work poora hua. Break lo ya agla block shuru karo!`,
      triggerDate,
      data: { kind: 'focus_complete' },
      exact: true,
      nowMs,
    });

    const nextTimer: PersistedFocusTimer = {
      endsAtMs,
      mode: params.mode,
      plannedMinutes: minutes,
      startedAtIso: new Date(nowMs).toISOString(),
      workspaceId: params.workspaceId,
      taskId: params.taskId ?? null,
      subjectId: params.subjectId ?? null,
      notifId,
    };

    await savePersistedTimer(nextTimer);
    set({ activeTimer: nextTimer });
  },

  completeActiveTimer: async () => {
    const timer = get().activeTimer;
    if (!timer) return null;
    if (timer.notifId) {
      await cancelNotificationById(timer.notifId);
    }
    const nowMs = Date.now();
    const elapsedMins = Math.max(
      1,
      Math.min(
        timer.plannedMinutes,
        Math.round((nowMs - Date.parse(timer.startedAtIso)) / 60000) || timer.plannedMinutes
      )
    );
    const saved = await createFocusSessionRecord({
      workspaceId: timer.workspaceId,
      taskId: timer.taskId,
      subjectId: timer.subjectId,
      mode: timer.mode,
      plannedMinutes: timer.plannedMinutes,
      actualMinutes: elapsedMins,
      startedAt: timer.startedAtIso,
      endedAt: new Date(nowMs).toISOString(),
      completed: nowMs >= timer.endsAtMs - 5000,
    });

    await savePersistedTimer(null);
    set((s) => ({
      activeTimer: null,
      sessions: [saved, ...s.sessions],
    }));
    return saved;
  },

  cancelActiveTimer: async () => {
    const timer = get().activeTimer;
    if (timer?.notifId) {
      await cancelNotificationById(timer.notifId);
    }
    await savePersistedTimer(null);
    set({ activeTimer: null });
  },
}));
