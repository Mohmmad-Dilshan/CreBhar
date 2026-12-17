import { extractDateKeyFromIso, formatDayHeading, formatLocalDateKey } from '@/core/utils/date';

import type { Task, TaskPartitions, UpcomingGroup } from './types';

function compareTasks(a: Task, b: Task): number {
  const aDone = a.doneAt !== null;
  const bDone = b.doneAt !== null;
  if (aDone !== bDone) {
    return aDone ? 1 : -1;
  }

  if (a.dueAt && b.dueAt) {
    const timeCmp = a.dueAt.localeCompare(b.dueAt);
    if (timeCmp !== 0) return timeCmp;
  } else if (a.dueAt && !b.dueAt) {
    return -1;
  } else if (!a.dueAt && b.dueAt) {
    return 1;
  }

  if (a.priority !== b.priority) {
    return b.priority - a.priority;
  }

  return b.id - a.id;
}

export function partitionTasks(
  allTasks: readonly Task[],
  referenceDate: Date = new Date()
): TaskPartitions {
  const todayKey = formatLocalDateKey(referenceDate);
  const overdueTasks: Task[] = [];
  const todayTasks: Task[] = [];
  const upcomingMap = new Map<string, Task[]>();

  for (const task of allTasks) {
    const dateKey = extractDateKeyFromIso(task.dueAt);

    if (dateKey === null || dateKey === todayKey) {
      todayTasks.push(task);
      continue;
    }

    if (dateKey < todayKey) {
      if (task.doneAt === null) {
        overdueTasks.push(task);
      }
      continue;
    }

    const bucket = upcomingMap.get(dateKey);
    if (bucket) {
      bucket.push(task);
    } else {
      upcomingMap.set(dateKey, [task]);
    }
  }

  overdueTasks.sort(compareTasks);
  todayTasks.sort(compareTasks);

  const upcomingGroups: UpcomingGroup[] = Array.from(upcomingMap.entries())
    .sort(([aKey], [bKey]) => aKey.localeCompare(bKey))
    .map(([dateKey, list]) => ({
      dateKey,
      title: formatDayHeading(dateKey, referenceDate),
      tasks: [...list].sort(compareTasks),
    }));

  const todayDoneCount = todayTasks.filter((t) => t.doneAt !== null).length;
  const todayPendingCount = todayTasks.length - todayDoneCount;
  const todayProgress = todayTasks.length > 0 ? todayDoneCount / todayTasks.length : 0;

  return {
    overdueTasks,
    todayTasks,
    todayPendingCount,
    todayDoneCount,
    todayProgress,
    upcomingGroups,
  };
}
