export type ImportantDayKind =
  'birthday' | 'anniversary' | 'deadline' | 'renewal' | 'exam' | 'custom';

export interface ImportantDay {
  id: number;
  title: string;
  date: string; // YYYY-MM-DD
  kind: ImportantDayKind;
  repeatYearly: boolean;
  remindDaysBefore: number;
  workspaceId: number | null;
  notifId: string | null;
  note: string | null;
  createdAt: string;
}

export interface CreateImportantDayInput {
  title: string;
  date: string; // YYYY-MM-DD
  kind?: ImportantDayKind;
  repeatYearly?: boolean;
  remindDaysBefore?: number;
  workspaceId?: number | null;
  note?: string | null;
}

export interface MonthlyReview {
  id: number;
  workspaceId: number | null;
  month: string; // YYYY-MM
  topFocus: string[];
  wins: string | null;
  misses: string | null;
  nextFocus: string | null;
  updatedAt: string;
}

export interface SaveMonthlyReviewInput {
  workspaceId?: number | null;
  month: string; // YYYY-MM
  topFocus: string[];
  wins?: string | null;
  misses?: string | null;
  nextFocus?: string | null;
}

export interface CalendarCell {
  dateKey: string; // YYYY-MM-DD
  dayNumber: number;
  inCurrentMonth: boolean;
  weekdayIndex: number; // 0 (Sun) .. 6 (Sat)
}
