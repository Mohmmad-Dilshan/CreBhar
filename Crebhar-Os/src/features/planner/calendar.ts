import { formatLocalDateKey } from '@/core/utils/date';

import type { CalendarCell, ImportantDay } from './types';

function parseDateParts(dateKey: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const probe = new Date(year, month - 1, day);
  if (probe.getFullYear() !== year || probe.getMonth() !== month - 1 || probe.getDate() !== day) {
    return null;
  }
  return { year, month, day };
}

export function isValidDateKey(dateKey: string): boolean {
  return parseDateParts(dateKey) !== null;
}

/**
 * Builds a 42-cell (6 rows x 7 cols, Sun-Sat) month calendar grid for YYYY-MM.
 */
export function buildMonthGrid(monthYYYYMM: string): CalendarCell[] {
  const match = /^(\d{4})-(\d{2})$/.exec(monthYYYYMM.trim());
  const now = new Date();
  const year = match ? Number(match[1]) : now.getFullYear();
  const month = match ? Number(match[2]) : now.getMonth() + 1;

  const firstOfMonth = new Date(year, month - 1, 1);
  const startOffset = firstOfMonth.getDay(); // 0 = Sun
  const gridStart = new Date(year, month - 1, 1 - startOffset);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    cells.push({
      dateKey: formatLocalDateKey(d),
      dayNumber: d.getDate(),
      inCurrentMonth: d.getFullYear() === year && d.getMonth() === month - 1,
      weekdayIndex: d.getDay(),
    });
  }
  return cells;
}

export function formatMonthHeading(monthYYYYMM: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthYYYYMM.trim());
  if (!match) return monthYYYYMM;
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const dt = new Date(y, m, 1);
  return dt.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function doesImportantDayMatchDate(item: ImportantDay, dateKey: string): boolean {
  if (!isValidDateKey(item.date) || !isValidDateKey(dateKey)) return false;
  if (!item.repeatYearly) {
    return item.date === dateKey;
  }
  const srcMonthDay = item.date.slice(5);
  const targetMonthDay = dateKey.slice(5);
  if (srcMonthDay === targetMonthDay) return true;
  // Handle Feb 29 birthdays on non-leap years on Feb 28
  if (srcMonthDay === '02-29' && targetMonthDay === '02-28') {
    const yr = Number(dateKey.slice(0, 4));
    const isLeap = (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
    return !isLeap;
  }
  return false;
}

/**
 * Computes the next occurrence Date (at 09:00 local) on or after referenceDate's calendar day.
 */
export function computeNextImportantOccurrence(
  item: ImportantDay,
  referenceDate: Date = new Date()
): Date | null {
  const parts = parseDateParts(item.date);
  if (!parts) return null;

  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  if (!item.repeatYearly) {
    const exact = new Date(parts.year, parts.month - 1, parts.day, 9, 0, 0, 0);
    return exact >= todayStart ? exact : null;
  }

  for (let yrOffset = 0; yrOffset <= 1; yrOffset += 1) {
    const candidateYear = referenceDate.getFullYear() + yrOffset;
    const candidateDay =
      parts.month === 2 &&
      parts.day === 29 &&
      !((candidateYear % 4 === 0 && candidateYear % 100 !== 0) || candidateYear % 400 === 0)
        ? 28
        : parts.day;
    const candidate = new Date(candidateYear, parts.month - 1, candidateDay, 9, 0, 0, 0);
    if (candidate >= todayStart) {
      return candidate;
    }
  }
  return null;
}

export function computeImportantDayReminderDate(
  item: ImportantDay,
  referenceDate: Date = new Date()
): Date | null {
  const occurrence = computeNextImportantOccurrence(item, referenceDate);
  if (!occurrence) return null;
  const daysBefore = Math.max(0, Math.min(60, Math.trunc(item.remindDaysBefore)));
  return new Date(
    occurrence.getFullYear(),
    occurrence.getMonth(),
    occurrence.getDate() - daysBefore,
    9,
    0,
    0,
    0
  );
}

export function daysUntilOccurrence(
  item: ImportantDay,
  referenceDate: Date = new Date()
): number | null {
  const occ = computeNextImportantOccurrence(item, referenceDate);
  if (!occ) return null;
  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const occStart = new Date(occ.getFullYear(), occ.getMonth(), occ.getDate());
  return Math.round((occStart.getTime() - todayStart.getTime()) / (24 * 60 * 60 * 1000));
}
