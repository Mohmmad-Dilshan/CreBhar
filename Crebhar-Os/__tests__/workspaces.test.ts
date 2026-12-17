import { partitionTasks, type Task } from '@/features/tasks';
import {
  expandWorkspaceIds,
  getDefaultCategoriesForKind,
  type Workspace,
} from '@/features/workspaces';

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { HIGH: 6, MAX: 7 },
  AndroidNotificationPriority: { MAX: 'max' },
  AndroidNotificationVisibility: { PUBLIC: 1 },
  AndroidAudioUsage: { ALARM: 4 },
  AndroidAudioContentType: { SONIFICATION: 4 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  setNotificationCategoryAsync: jest.fn(async () => ({ identifier: 'cat', actions: [] })),
  scheduleNotificationAsync: jest.fn(async () => 'notif-mock'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
}));

function makeWorkspace(overrides: Partial<Workspace> & { id: number; name: string }): Workspace {
  return {
    kind: 'personal',
    parentId: null,
    color: '#0D9488',
    icon: 'home',
    sortOrder: 0,
    archived: false,
    createdAt: '2026-04-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeTask(overrides: Partial<Task> & { id: number; title: string }): Task {
  return {
    notes: null,
    dueAt: '2026-04-15T10:00:00',
    block: 'morning',
    priority: 1,
    repeatRule: null,
    alarmOn: false,
    notifId: null,
    workspaceId: 1,
    categoryId: null,
    projectId: null,
    tripId: null,
    subjectId: null,
    goalId: null,
    module: 'tasks',
    doneAt: null,
    createdAt: '2026-04-15T08:00:00.000Z',
    updatedAt: '2026-04-15T08:00:00.000Z',
    ...overrides,
  };
}

describe('v0.7 workspaces & workspace-scoped tasks isolation', () => {
  test('expandWorkspaceIds handles All (null), single workspace, and group sub-workspaces', () => {
    const list: Workspace[] = [
      makeWorkspace({ id: 1, name: 'Personal', kind: 'personal' }),
      makeWorkspace({ id: 2, name: 'Office', kind: 'office' }),
      makeWorkspace({ id: 3, name: 'Client Ops', kind: 'group' }),
      makeWorkspace({ id: 4, name: 'Portal A', kind: 'affiliate', parentId: 3 }),
      makeWorkspace({ id: 5, name: 'Portal B', kind: 'affiliate', parentId: 3 }),
      makeWorkspace({ id: 6, name: 'Old Sub', kind: 'affiliate', parentId: 3, archived: true }),
    ];

    expect(expandWorkspaceIds(null, list)).toBeNull();
    expect(expandWorkspaceIds(1, list)).toEqual([1]);
    expect(expandWorkspaceIds(3, list)).toEqual([3, 4, 5]);
    expect(expandWorkspaceIds(4, list)).toEqual([4]);
  });

  test('partitionTasks strictly isolates tasks per workspace or parent group', () => {
    const ref = new Date(2026, 3, 15, 9, 0); // 15 Apr 2026
    const tasks: Task[] = [
      makeTask({ id: 1, title: 'Personal milk', workspaceId: 1, dueAt: '2026-04-15T09:00:00' }),
      makeTask({ id: 2, title: 'Office deck', workspaceId: 2, dueAt: '2026-04-15T11:00:00' }),
      makeTask({ id: 3, title: 'Portal A banner', workspaceId: 4, dueAt: '2026-04-16T10:00:00' }),
      makeTask({ id: 4, title: 'Portal B deploy', workspaceId: 5, dueAt: '2026-04-15T14:00:00' }),
    ];

    const personal = partitionTasks(tasks, ref, [1]);
    expect(personal.todayTasks.map((t) => t.title)).toEqual(['Personal milk']);
    expect(personal.upcomingGroups).toHaveLength(0);

    const clientOpsGroup = partitionTasks(tasks, ref, [3, 4, 5]);
    expect(clientOpsGroup.todayTasks.map((t) => t.title)).toEqual(['Portal B deploy']);
    expect(clientOpsGroup.upcomingGroups.flatMap((g) => g.tasks.map((t) => t.title))).toEqual([
      'Portal A banner',
    ]);

    const all = partitionTasks(tasks, ref, null);
    expect(all.todayTasks).toHaveLength(3);
  });

  test('getDefaultCategoriesForKind seeds distinct expense/income/task categories by kind', () => {
    const personalCats = getDefaultCategoriesForKind('personal');
    const officeCats = getDefaultCategoriesForKind('office');
    const startupCats = getDefaultCategoriesForKind('startup');

    expect(personalCats.some((c) => c.kind === 'expense')).toBe(true);
    expect(personalCats.some((c) => c.kind === 'income')).toBe(true);
    expect(personalCats.some((c) => c.kind === 'task')).toBe(true);
    expect(officeCats.some((c) => c.name.includes('Travel / Petrol'))).toBe(true);
    expect(startupCats.some((c) => c.name.includes('Tools & Hosting'))).toBe(true);
  });
});
