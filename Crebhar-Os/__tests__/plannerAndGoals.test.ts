import {
  computeGoalProgress,
  filterGoalsByWorkspaces,
  type Goal,
  type Milestone,
} from '@/features/goals';
import {
  buildMonthGrid,
  computeImportantDayReminderDate,
  computeNextImportantOccurrence,
  daysUntilOccurrence,
  doesImportantDayMatchDate,
  isValidDateKey,
  type ImportantDay,
} from '@/features/planner';

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { HIGH: 6, MAX: 7 },
  AndroidNotificationPriority: { MAX: 'max', HIGH: 'high', DEFAULT: 'default' },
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

function makeImportantDay(
  overrides: Partial<ImportantDay> & { id: number; title: string; date: string }
): ImportantDay {
  return {
    kind: 'birthday',
    repeatYearly: true,
    remindDaysBefore: 1,
    workspaceId: null,
    notifId: null,
    note: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeGoal(overrides: Partial<Goal> & { id: number; title: string }): Goal {
  return {
    workspaceId: 1,
    description: null,
    unit: '%',
    targetValue: 100,
    currentValue: 0,
    deadline: null,
    status: 'active',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('v0.8 planner calendar & important days', () => {
  test('buildMonthGrid creates 42 cells anchored to Sunday-Saturday', () => {
    const april2026 = buildMonthGrid('2026-04');
    expect(april2026).toHaveLength(42);
    // April 1, 2026 is a Wednesday -> first row starts March 29 (Sunday)
    expect(april2026[0]?.dateKey).toBe('2026-03-29');
    expect(april2026[0]?.inCurrentMonth).toBe(false);
    expect(april2026[3]?.dateKey).toBe('2026-04-01');
    expect(april2026[3]?.inCurrentMonth).toBe(true);
    expect(april2026.filter((c) => c.inCurrentMonth)).toHaveLength(30);
  });

  test('isValidDateKey rejects invalid calendar dates like Feb 30', () => {
    expect(isValidDateKey('2026-04-15')).toBe(true);
    expect(isValidDateKey('2024-02-29')).toBe(true);
    expect(isValidDateKey('2026-02-29')).toBe(false);
    expect(isValidDateKey('2026-13-01')).toBe(false);
  });

  test('yearly repeat matching and leap-year Feb 29 handling', () => {
    const leapBday = makeImportantDay({
      id: 1,
      title: 'Leap Day Birthday',
      date: '2024-02-29',
      repeatYearly: true,
    });
    expect(doesImportantDayMatchDate(leapBday, '2026-02-28')).toBe(true);
    expect(doesImportantDayMatchDate(leapBday, '2028-02-29')).toBe(true);
    expect(doesImportantDayMatchDate(leapBday, '2028-02-28')).toBe(false);

    const oneTime = makeImportantDay({
      id: 2,
      title: 'Visa Interview',
      date: '2026-06-10',
      kind: 'deadline',
      repeatYearly: false,
    });
    expect(doesImportantDayMatchDate(oneTime, '2026-06-10')).toBe(true);
    expect(doesImportantDayMatchDate(oneTime, '2027-06-10')).toBe(false);
  });

  test('computeNextImportantOccurrence & reminder N days before rolls over cleanly across year', () => {
    const ref = new Date(2026, 4, 20, 14, 0); // May 20, 2026
    const passedThisYear = makeImportantDay({
      id: 1,
      title: 'Jan Renewal',
      date: '2020-01-15',
      kind: 'renewal',
      repeatYearly: true,
      remindDaysBefore: 3,
    });

    const next = computeNextImportantOccurrence(passedThisYear, ref);
    expect(next?.getFullYear()).toBe(2027);
    expect(next?.getMonth()).toBe(0);
    expect(next?.getDate()).toBe(15);

    const reminder = computeImportantDayReminderDate(passedThisYear, ref);
    expect(reminder?.getFullYear()).toBe(2027);
    expect(reminder?.getMonth()).toBe(0);
    expect(reminder?.getDate()).toBe(12);

    const soonItem = makeImportantDay({
      id: 2,
      title: 'Exam',
      date: '2026-05-25',
      repeatYearly: false,
    });
    expect(daysUntilOccurrence(soonItem, ref)).toBe(5);
  });
});

describe('v0.8 goals & milestones progress', () => {
  test('computeGoalProgress blends numeric values, milestones, and linked tasks accurately', () => {
    const goal = makeGoal({
      id: 1,
      title: 'DSA 100 problems',
      targetValue: 100,
      currentValue: 50,
    });
    const ms: Milestone[] = [
      { id: 1, goalId: 1, title: 'Arrays', done: true, dueDate: null, sortOrder: 0 },
      { id: 2, goalId: 1, title: 'Graphs', done: false, dueDate: null, sortOrder: 1 },
    ];

    const summary = computeGoalProgress(goal, ms, 4, 3);
    expect(summary.numericPercent).toBe(50);
    expect(summary.milestonePercent).toBe(50);
    expect(summary.overallPercent).toBe(50);
    expect(summary.doneMilestones).toBe(1);
    expect(summary.totalMilestones).toBe(2);
    expect(summary.linkedTasksDone).toBe(3);

    const doneGoal = makeGoal({ id: 2, title: 'Ship v0.8', status: 'done', currentValue: 1 });
    expect(computeGoalProgress(doneGoal, []).overallPercent).toBe(100);
  });

  test('filterGoalsByWorkspaces isolates goals strictly by workspace', () => {
    const list = [
      makeGoal({ id: 1, title: 'Health', workspaceId: 1 }),
      makeGoal({ id: 2, title: 'Office Cert', workspaceId: 2 }),
      makeGoal({ id: 3, title: 'Startup Launch', workspaceId: 4 }),
    ];

    expect(filterGoalsByWorkspaces(list, null)).toHaveLength(3);
    expect(filterGoalsByWorkspaces(list, [1]).map((g) => g.title)).toEqual(['Health']);
    expect(filterGoalsByWorkspaces(list, [2, 4]).map((g) => g.id)).toEqual([2, 3]);
  });
});
