import { create } from 'zustand';

import { cancelNotificationById, scheduleOneShotReminderNotification } from '@/core/notifications';

import { computeImportantDayReminderDate } from './calendar';
import {
  createImportantDayRecord,
  deleteImportantDayRecord,
  listImportantDayRecords,
  listMonthlyReviewRecords,
  updateImportantDayNotifRecord,
  upsertMonthlyReviewRecord,
} from './repository';
import type {
  CreateImportantDayInput,
  ImportantDay,
  MonthlyReview,
  SaveMonthlyReviewInput,
} from './types';

interface PlannerState {
  importantDays: ImportantDay[];
  monthlyReviews: MonthlyReview[];
  hydrated: boolean;

  hydrate: () => Promise<void>;
  addImportantDay: (input: CreateImportantDayInput) => Promise<ImportantDay>;
  deleteImportantDay: (id: number) => Promise<void>;
  saveMonthlyReview: (input: SaveMonthlyReviewInput) => Promise<MonthlyReview>;
  rescheduleAllImportantDays: () => Promise<void>;
}

async function scheduleImportantDayNotification(item: ImportantDay): Promise<string | null> {
  const triggerDate = computeImportantDayReminderDate(item);
  if (!triggerDate) return null;
  const daysWord = item.remindDaysBefore === 0 ? 'Aaj' : `${item.remindDaysBefore} din baad`;
  return scheduleOneShotReminderNotification({
    title: `${item.title} (${item.kind})`,
    body: `${daysWord}: ${item.date}. Taiyaari dekh lo!`,
    triggerDate,
    data: { kind: 'important_day', importantDayId: item.id },
    exact: false,
  });
}

export const usePlannerStore = create<PlannerState>((set, get) => ({
  importantDays: [],
  monthlyReviews: [],
  hydrated: false,

  hydrate: async () => {
    const [daysList, reviewsList] = await Promise.all([
      listImportantDayRecords(),
      listMonthlyReviewRecords(),
    ]);
    set({
      importantDays: daysList,
      monthlyReviews: reviewsList,
      hydrated: true,
    });
  },

  addImportantDay: async (input) => {
    let created = await createImportantDayRecord(input, null);
    const notifId = await scheduleImportantDayNotification(created);
    if (notifId) {
      created = (await updateImportantDayNotifRecord(created.id, notifId)) ?? created;
    }
    set((s) => ({
      importantDays: [...s.importantDays, created].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    return created;
  },

  deleteImportantDay: async (id) => {
    const target = get().importantDays.find((d) => d.id === id);
    if (target?.notifId) {
      await cancelNotificationById(target.notifId);
    }
    const ok = await deleteImportantDayRecord(id);
    if (ok) {
      set((s) => ({
        importantDays: s.importantDays.filter((d) => d.id !== id),
      }));
    }
  },

  saveMonthlyReview: async (input) => {
    const saved = await upsertMonthlyReviewRecord(input);
    set((s) => ({
      monthlyReviews: [saved, ...s.monthlyReviews.filter((r) => r.id !== saved.id)],
    }));
    return saved;
  },

  rescheduleAllImportantDays: async () => {
    const items = get().importantDays;
    for (const item of items) {
      if (item.notifId) {
        await cancelNotificationById(item.notifId);
      }
      const nextNotif = await scheduleImportantDayNotification(item);
      if (nextNotif !== item.notifId) {
        await updateImportantDayNotifRecord(item.id, nextNotif);
      }
    }
    await get().hydrate();
  },
}));
