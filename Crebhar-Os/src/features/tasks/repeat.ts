import { addDaysToDate, formatLocalDateKey, parseLocalIsoDateTime } from '@/core/utils/date';

export const WEEKDAY_CODES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;
export type WeekdayCode = (typeof WEEKDAY_CODES)[number];

const WEEKDAY_LABELS: Record<WeekdayCode, string> = {
  SUN: 'Sun',
  MON: 'Mon',
  TUE: 'Tue',
  WED: 'Wed',
  THU: 'Thu',
  FRI: 'Fri',
  SAT: 'Sat',
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function daysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export function isValidRepeatRule(rule: string | null): boolean {
  if (!rule) return false;
  if (rule === 'daily') return true;
  if (rule.startsWith('weekly:')) {
    const codes = rule
      .slice('weekly:'.length)
      .split(',')
      .map((s) => s.trim())
      .filter((s) => (WEEKDAY_CODES as readonly string[]).includes(s));
    return codes.length > 0;
  }
  if (rule.startsWith('monthly:')) {
    const day = Number(rule.slice('monthly:'.length));
    return Number.isInteger(day) && day >= 1 && day <= 31;
  }
  return false;
}

export function parseWeeklyCodes(rule: string | null): WeekdayCode[] {
  if (!rule || !rule.startsWith('weekly:')) return [];
  return rule
    .slice('weekly:'.length)
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter((s): s is WeekdayCode => (WEEKDAY_CODES as readonly string[]).includes(s));
}

export function formatRepeatLabel(rule: string | null): string | null {
  if (!rule) return null;
  if (rule === 'daily') return 'Roz';
  if (rule.startsWith('weekly:')) {
    const codes = parseWeeklyCodes(rule);
    if (codes.length === 0) return null;
    return codes.map((c) => WEEKDAY_LABELS[c]).join(', ');
  }
  if (rule.startsWith('monthly:')) {
    const day = Number(rule.slice('monthly:'.length));
    if (!Number.isInteger(day) || day < 1 || day > 31) return null;
    return `Har mahine ${day}`;
  }
  return null;
}

/**
 * Computes the next occurrence ISO datetime (`YYYY-MM-DDTHH:mm:00`) strictly after
 * `currentDueAt` (or `referenceDate` if `currentDueAt` is null), preserving local HH:mm.
 */
export function computeNextRepeatDueAt(
  currentDueAt: string | null,
  repeatRule: string | null,
  referenceDate: Date = new Date()
): string | null {
  if (!repeatRule || !isValidRepeatRule(repeatRule)) return null;

  const baseDate = parseLocalIsoDateTime(currentDueAt) ?? referenceDate;
  const hh = pad2(baseDate.getHours());
  const mm = pad2(baseDate.getMinutes());

  if (repeatRule === 'daily') {
    const nextDay = addDaysToDate(baseDate, 1);
    return `${formatLocalDateKey(nextDay)}T${hh}:${mm}:00`;
  }

  if (repeatRule.startsWith('weekly:')) {
    const codes = parseWeeklyCodes(repeatRule);
    const allowedDays = new Set<number>(codes.map((c) => WEEKDAY_CODES.indexOf(c)));
    for (let offset = 1; offset <= 7; offset += 1) {
      const candidate = addDaysToDate(baseDate, offset);
      if (allowedDays.has(candidate.getDay())) {
        return `${formatLocalDateKey(candidate)}T${hh}:${mm}:00`;
      }
    }
    return null;
  }

  if (repeatRule.startsWith('monthly:')) {
    const targetDay = Number(repeatRule.slice('monthly:'.length));
    const nextMonthIndex = baseDate.getMonth() + 1;
    const targetYear = baseDate.getFullYear() + Math.floor(nextMonthIndex / 12);
    const normalizedMonth = nextMonthIndex % 12;
    const clampedDay = Math.min(targetDay, daysInMonth(targetYear, normalizedMonth));
    const nextDate = new Date(targetYear, normalizedMonth, clampedDay);
    return `${formatLocalDateKey(nextDate)}T${hh}:${mm}:00`;
  }

  return null;
}
