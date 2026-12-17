import {
  deriveRoutineBlockKey,
  extractDateKeyFromIso,
  extractTimeFromIso,
  formatDayHeading,
  formatLocalDateKey,
} from '@/core/utils/date';

import type {
  RoutineBlockGroup,
  Task,
  TaskPartitions,
  TodayRoutineGroupKey,
  UpcomingGroup,
} from './types';

const ROUTINE_ORDER: { key: TodayRoutineGroupKey; title: string }[] = [
  { key: 'morning', title: 'Subah' },
  { key: 'afternoon', title: 'Dopahar' },
  { key: 'evening', title: 'Shaam' },
  { key: 'night', title: 'Raat' },
  { key: 'anytime', title: 'Bina time' },
];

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

function resolveRoutineGroupKey(task: Task): TodayRoutineGroupKey {
  if (
    task.block === 'morning' ||
    task.block === 'afternoon' ||
    task.block === 'evening' ||
    task.block === 'night'
  ) {
    return task.block;
  }
  const derived = deriveRoutineBlockKey(extractTimeFromIso(task.dueAt));
  return derived ?? 'anytime';
}

export function partitionTasks(
  allTasks: readonly Task[],
  referenceDate: Date = new Date(),
  workspaceIds: readonly number[] | null = null
): TaskPartitions {
  const todayKey = formatLocalDateKey(referenceDate);
  const allowedWs = workspaceIds ? new Set(workspaceIds) : null;
  const overdueTasks: Task[] = [];
  const todayTasks: Task[] = [];
  const upcomingMap = new Map<string, Task[]>();

  for (const task of allTasks) {
    if (allowedWs && (task.workspaceId === null || !allowedWs.has(task.workspaceId))) {
      continue;
    }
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

  const pendingBuckets: Record<TodayRoutineGroupKey, Task[]> = {
    morning: [],
    afternoon: [],
    evening: [],
    night: [],
    anytime: [],
  };

  for (const task of todayTasks) {
    if (task.doneAt !== null) continue;
    const key = resolveRoutineGroupKey(task);
    pendingBuckets[key].push(task);
  }

  const todayRoutineGroups: RoutineBlockGroup[] = ROUTINE_ORDER.map(({ key, title }) => ({
    key,
    title,
    tasks: pendingBuckets[key],
  })).filter((group) => group.tasks.length > 0);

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
    todayRoutineGroups,
    todayPendingCount,
    todayDoneCount,
    todayProgress,
    upcomingGroups,
  };
}
