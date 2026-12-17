import { addDaysToDate, formatLocalDateKey } from '@/core/utils/date';

import type { DailySeriesPoint, Habit, HabitLog, HabitStreakSummary } from './types';

function isWeekday(date: Date): boolean {
  const d = date.getDay();
  return d >= 1 && d <= 5;
}

function getIsoWeekKey(date: Date): string {
  const temp = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  temp.setDate(temp.getDate() + 3 - ((temp.getDay() + 6) % 7));
  const week1 = new Date(temp.getFullYear(), 0, 4);
  const weekNum =
    1 +
    Math.round(
      ((temp.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7
    );
  return `${temp.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

export function computeHabitStreak(
  habit: Habit,
  allLogs: readonly HabitLog[],
  referenceDate: Date = new Date()
): HabitStreakSummary {
  const doneSet = new Set(
    allLogs.filter((l) => l.habitId === habit.id && l.done).map((l) => l.date)
  );
  const todayKey = formatLocalDateKey(referenceDate);
  const doneToday = doneSet.has(todayKey);

  if (doneSet.size === 0) {
    return { currentStreak: 0, bestStreak: 0, doneToday: false, totalCompletions: 0 };
  }

  if (habit.frequency === 'weekly') {
    const loggedWeeks = new Set<string>();
    for (const dateKey of doneSet) {
      const p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
      if (p) {
        loggedWeeks.add(getIsoWeekKey(new Date(Number(p[1]), Number(p[2]) - 1, Number(p[3]))));
      }
    }
    let currentStreak = 0;
    let cursor = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    );
    if (!loggedWeeks.has(getIsoWeekKey(cursor))) {
      cursor = addDaysToDate(cursor, -7);
    }
    while (loggedWeeks.has(getIsoWeekKey(cursor)) && currentStreak < 520) {
      currentStreak += 1;
      cursor = addDaysToDate(cursor, -7);
    }
    return {
      currentStreak,
      bestStreak: Math.max(currentStreak, loggedWeeks.size > 0 ? 1 : 0),
      doneToday,
      totalCompletions: doneSet.size,
    };
  }

  // daily or weekdays
  let currentStreak = 0;
  let cursor = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  // Allow streak from yesterday if today hasn't been checked yet
  if (!doneSet.has(formatLocalDateKey(cursor))) {
    cursor = addDaysToDate(cursor, -1);
  }
  for (let steps = 0; steps < 730; steps += 1) {
    const key = formatLocalDateKey(cursor);
    if (habit.frequency === 'weekdays' && !isWeekday(cursor)) {
      if (doneSet.has(key)) currentStreak += 1;
      cursor = addDaysToDate(cursor, -1);
      continue;
    }
    if (!doneSet.has(key)) break;
    currentStreak += 1;
    cursor = addDaysToDate(cursor, -1);
  }

  // Compute bestStreak over sorted unique date keys
  const sortedDates = Array.from(doneSet).sort();
  let bestStreak = 0;
  let run = 0;
  let prevDate: Date | null = null;
  for (const ds of sortedDates) {
    const p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ds);
    if (!p) continue;
    const d = new Date(Number(p[1]), Number(p[2]) - 1, Number(p[3]));
    if (!prevDate) {
      run = 1;
    } else {
      const gap = Math.round((d.getTime() - prevDate.getTime()) / 86400000);
      if (gap === 1 || (habit.frequency === 'weekdays' && gap <= 3 && prevDate.getDay() === 5)) {
        run += 1;
      } else {
        run = 1;
      }
    }
    if (run > bestStreak) bestStreak = run;
    prevDate = d;
  }

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    doneToday,
    totalCompletions: doneSet.size,
  };
}

export function buildLast7DaysHabitSeries(
  habitsList: readonly Habit[],
  logs: readonly HabitLog[],
  referenceDate: Date = new Date()
): DailySeriesPoint[] {
  const activeHabits = habitsList.filter((h) => !h.archived);
  const activeIds = new Set(activeHabits.map((h) => h.id));
  const series: DailySeriesPoint[] = [];

  for (let offset = -6; offset <= 0; offset += 1) {
    const d = addDaysToDate(referenceDate, offset);
    const key = formatLocalDateKey(d);
    const completedCount = logs.filter(
      (l) => l.done && l.date === key && activeIds.has(l.habitId)
    ).length;
    series.push({
      dateKey: key,
      label: d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 3),
      completedCount,
      totalTarget: Math.max(1, activeHabits.length),
    });
  }
  return series;
}

export function findBestDayOfWeek(points: readonly DailySeriesPoint[]): DailySeriesPoint | null {
  if (points.length === 0) return null;
  let best = points[0]!;
  for (const pt of points) {
    if (pt.completedCount > best.completedCount) {
      best = pt;
    }
  }
  return best.completedCount > 0 ? best : null;
}
