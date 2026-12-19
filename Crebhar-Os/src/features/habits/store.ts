import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { cancelNotificationById, scheduleDailyNightReviewNotification } from '@/core/notifications';

import {
  createHabitRecord,
  deleteHabitRecord,
  listHabitLogsRecords,
  listHabitsRecords,
  toggleHabitLogRecord,
  updateHabitRecord,
} from './repository';
import type { Habit, HabitFrequency, HabitLog, NightReviewPrefs } from './types';

const NIGHT_REVIEW_KEY = 'crebhar.habits.night_review_v1';
const DEFAULT_NIGHT_REVIEW: NightReviewPrefs = {
  enabled: false,
  hour: 21,
  minute: 30,
  notifId: null,
};

interface HabitsState {
  habits: Habit[];
  logs: HabitLog[];
  nightReview: NightReviewPrefs;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  addHabit: (input: {
    workspaceId: number;
    title: string;
    frequency?: HabitFrequency;
    reminderTime?: string | null;
  }) => Promise<Habit>;
  updateHabit: (
    habitId: number,
    patch: { title?: string; frequency?: HabitFrequency }
  ) => Promise<void>;
  toggleHabitForDate: (habitId: number, dateYYYYMMDD: string) => Promise<void>;
  deleteHabit: (habitId: number) => Promise<void>;
  configureNightReview: (params: {
    enabled: boolean;
    hour: number;
    minute: number;
  }) => Promise<void>;
}

export const useHabitsStore = create<HabitsState>((set, get) => ({
  habits: [],
  logs: [],
  nightReview: { ...DEFAULT_NIGHT_REVIEW },
  hydrated: false,

  hydrate: async () => {
    const [habitsList, logsList, rawPref] = await Promise.all([
      listHabitsRecords(),
      listHabitLogsRecords(),
      AsyncStorage.getItem(NIGHT_REVIEW_KEY).catch(() => null),
    ]);
    let nightReview = { ...DEFAULT_NIGHT_REVIEW };
    if (rawPref) {
      try {
        const parsed = JSON.parse(rawPref) as Partial<NightReviewPrefs>;
        nightReview = {
          enabled: Boolean(parsed.enabled),
          hour: typeof parsed.hour === 'number' ? parsed.hour : 21,
          minute: typeof parsed.minute === 'number' ? parsed.minute : 30,
          notifId: typeof parsed.notifId === 'string' ? parsed.notifId : null,
        };
      } catch {
        nightReview = { ...DEFAULT_NIGHT_REVIEW };
      }
    }
    set({ habits: habitsList, logs: logsList, nightReview, hydrated: true });
  },

  addHabit: async (input) => {
    const created = await createHabitRecord(input);
    set((s) => ({ habits: [...s.habits, created] }));
    return created;
  },

  updateHabit: async (habitId, patch) => {
    const updated = await updateHabitRecord(habitId, patch);
    if (updated) {
      set((s) => ({ habits: s.habits.map((h) => (h.id === habitId ? updated : h)) }));
    }
  },

  toggleHabitForDate: async (habitId, dateYYYYMMDD) => {
    const updated = await toggleHabitLogRecord(habitId, dateYYYYMMDD);
    set((s) => ({
      logs: [...s.logs.filter((l) => l.id !== updated.id), updated],
    }));
  },

  deleteHabit: async (habitId) => {
    const ok = await deleteHabitRecord(habitId);
    if (ok) {
      set((s) => ({
        habits: s.habits.filter((h) => h.id !== habitId),
        logs: s.logs.filter((l) => l.habitId !== habitId),
      }));
    }
  },

  configureNightReview: async ({ enabled, hour, minute }) => {
    const prev = get().nightReview;
    if (prev.notifId) {
      await cancelNotificationById(prev.notifId);
    }
    let nextNotifId: string | null = null;
    if (enabled) {
      nextNotifId = await scheduleDailyNightReviewNotification({ hour, minute });
    }
    const nextPrefs: NightReviewPrefs = {
      enabled,
      hour,
      minute,
      notifId: nextNotifId,
    };
    await AsyncStorage.setItem(NIGHT_REVIEW_KEY, JSON.stringify(nextPrefs)).catch(() => {});
    set({ nightReview: nextPrefs });
  },
}));
