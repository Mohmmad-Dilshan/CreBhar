export type HabitFrequency = 'daily' | 'weekdays' | 'weekly';

export interface Habit {
  id: number;
  workspaceId: number;
  title: string;
  frequency: HabitFrequency;
  reminderTime: string | null; // HH:MM
  color: string;
  archived: boolean;
  createdAt: string;
}

export interface HabitLog {
  id: number;
  habitId: number;
  date: string; // YYYY-MM-DD
  done: boolean;
}

export interface HabitStreakSummary {
  currentStreak: number;
  bestStreak: number;
  doneToday: boolean;
  totalCompletions: number;
}

export interface DailySeriesPoint {
  dateKey: string;
  label: string;
  completedCount: number;
  totalTarget: number;
}

export interface NightReviewPrefs {
  enabled: boolean;
  hour: number; // 0..23
  minute: number; // 0..59
  notifId: string | null;
}
