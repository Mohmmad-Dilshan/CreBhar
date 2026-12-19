import { partitionTasks, useTasksStore } from '../src/features/tasks';
import * as repo from '../src/features/tasks/repository';
import type { Task } from '../src/features/tasks';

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

function makeTask(overrides: Partial<Task> & { id: number; title: string }): Task {
  return {
    notes: null,
    dueAt: '2026-12-17T18:00:00',
    block: 'evening',
    priority: 1,
    repeatRule: null,
    alarmOn: false,
    notifId: null,
    workspaceId: null,
    categoryId: null,
    projectId: null,
    tripId: null,
    subjectId: null,
    goalId: null,
    module: null,
    doneAt: null,
    createdAt: '2026-12-17T08:00:00.000Z',
    updatedAt: '2026-12-17T08:00:00.000Z',
    ...overrides,
  };
}

describe('partitionTasks selector', () => {
  const ref = new Date(2026, 11, 17, 10, 0); // 17 Dec 2026

  it('returns zero counts and empty groups when there are no tasks', () => {
    const res = partitionTasks([], ref);
    expect(res.overdueTasks).toEqual([]);
    expect(res.todayTasks).toEqual([]);
    expect(res.todayPendingCount).toBe(0);
    expect(res.todayDoneCount).toBe(0);
    expect(res.todayProgress).toBe(0);
    expect(res.upcomingGroups).toEqual([]);
  });

  it('separates overdue pending, today tasks, undated tasks, and chronological upcoming groups', () => {
    const sample: Task[] = [
      makeTask({ id: 1, title: 'Old unpaid bill', dueAt: '2026-12-15T10:00:00', doneAt: null }),
      makeTask({
        id: 2,
        title: 'Old completed',
        dueAt: '2026-12-15T10:00:00',
        doneAt: '2026-12-15T12:00:00.000Z',
      }),
      makeTask({ id: 3, title: 'Evening gym', dueAt: '2026-12-17T19:00:00', doneAt: null }),
      makeTask({
        id: 4,
        title: 'Morning chai',
        dueAt: '2026-12-17T07:00:00',
        doneAt: '2026-12-17T07:15:00.000Z',
      }),
      makeTask({ id: 5, title: 'No date quick note', dueAt: null, block: null }),
      makeTask({ id: 6, title: 'Tomorrow script', dueAt: '2026-12-18T10:00:00' }),
      makeTask({ id: 7, title: 'Next week review', dueAt: '2026-12-21T16:00:00' }),
      makeTask({ id: 8, title: 'Day after dentist', dueAt: '2026-12-19T11:00:00' }),
    ];

    const res = partitionTasks(sample, ref);

    // Overdue shows only pending past tasks (done past tasks are omitted)
    expect(res.overdueTasks.map((t) => t.id)).toEqual([1]);

    // Today includes today dated + undated; pending sorted before done
    expect(res.todayTasks.map((t) => t.id)).toEqual([3, 5, 4]);
    expect(res.todayRoutineGroups.map((g) => g.title)).toEqual(['Shaam', 'Bina time']);
    expect(res.todayPendingCount).toBe(2);
    expect(res.todayDoneCount).toBe(1);
    expect(res.todayProgress).toBeCloseTo(1 / 3);

    // Upcoming groups sorted chronologically with Hinglish titles
    expect(res.upcomingGroups.map((g) => g.title)).toEqual(['Kal', 'Parso', 'Mon, 21 Dec']);
    expect(res.upcomingGroups[0]?.tasks.map((t) => t.id)).toEqual([6]);
    expect(res.upcomingGroups[1]?.tasks.map((t) => t.id)).toEqual([8]);
    expect(res.upcomingGroups[2]?.tasks.map((t) => t.id)).toEqual([7]);
  });
});

describe('useTasksStore persistence and rollback', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    useTasksStore.setState({
      tasks: [],
      hydrated: false,
      loading: false,
      error: null,
      lastDeleted: null,
      toast: null,
      addSheetOpen: false,
      addSheetDefaultDay: 'today',
    });
  });

  it('hydrates, adds, toggles done, deletes, and undoes delete cleanly', async () => {
    const initialTask = makeTask({ id: 10, title: 'Existing SQLite task' });
    const addedTask = makeTask({ id: 11, title: 'Call client', alarmOn: false });
    const doneTask = { ...addedTask, doneAt: '2026-12-17T10:05:00.000Z' };

    jest.spyOn(repo, 'listAllTasks').mockResolvedValueOnce([initialTask]);
    jest.spyOn(repo, 'createTaskRecord').mockResolvedValueOnce(addedTask);
    jest.spyOn(repo, 'setTaskDoneState').mockResolvedValueOnce(doneTask);
    jest.spyOn(repo, 'deleteTaskRecord').mockResolvedValueOnce(true);
    jest.spyOn(repo, 'restoreTaskRecord').mockResolvedValueOnce(addedTask);

    await useTasksStore.getState().hydrate();
    expect(useTasksStore.getState().hydrated).toBe(true);
    expect(useTasksStore.getState().tasks).toHaveLength(1);

    const created = await useTasksStore.getState().addTask({
      title: 'Call client',
      dayChoice: 'today',
      timeHHMM: '18:00',
      priority: 1,
      alarmOn: false,
    });
    expect(created?.id).toBe(11);
    expect(useTasksStore.getState().tasks).toHaveLength(2);

    const toggled = await useTasksStore.getState().toggleTaskDone(11);
    expect(toggled).toBe(true);
    expect(useTasksStore.getState().tasks.find((t) => t.id === 11)?.doneAt).not.toBeNull();

    await useTasksStore.getState().deleteTask(11);
    expect(useTasksStore.getState().tasks).toHaveLength(1);
    expect(useTasksStore.getState().toast?.undoAvailable).toBe(true);

    await useTasksStore.getState().undoDelete();
    expect(useTasksStore.getState().tasks).toHaveLength(2);
  });

  it('rolls back optimistic toggle if SQLite update fails', async () => {
    const task = makeTask({ id: 20, title: 'Persisted check', doneAt: null });
    useTasksStore.setState({ tasks: [task], hydrated: true });

    jest.spyOn(repo, 'setTaskDoneState').mockRejectedValueOnce(new Error('SQLite disk error'));

    const result = await useTasksStore.getState().toggleTaskDone(20);
    expect(result).toBe(false);
    expect(useTasksStore.getState().tasks[0]?.doneAt).toBeNull();
    expect(useTasksStore.getState().error).toBe('SQLite disk error');
  });

  it('spawns next repeat occurrence when completing a repeating task and keeps old in history', async () => {
    const repeating = makeTask({
      id: 40,
      title: 'Paani pina',
      dueAt: '2026-12-17T08:00:00',
      block: 'morning',
      repeatRule: 'daily',
      alarmOn: false,
      doneAt: null,
    });
    const completedOld = { ...repeating, doneAt: '2026-12-17T08:05:00.000Z' };
    const nextSpawned = makeTask({
      id: 41,
      title: 'Paani pina',
      dueAt: '2026-12-18T08:00:00',
      block: 'morning',
      repeatRule: 'daily',
      alarmOn: false,
      doneAt: null,
    });

    useTasksStore.setState({ tasks: [repeating], hydrated: true });
    jest.spyOn(repo, 'setTaskDoneState').mockResolvedValueOnce(completedOld);
    const createSpy = jest.spyOn(repo, 'createTaskRecord').mockResolvedValueOnce(nextSpawned);

    await useTasksStore.getState().toggleTaskDone(40);
    const all = useTasksStore.getState().tasks;

    expect(all).toHaveLength(2);
    expect(all.find((t) => t.id === 40)?.doneAt).not.toBeNull();
    expect(all.find((t) => t.id === 41)?.dueAt).toBe('2026-12-18T08:00:00');
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        explicitDueAt: '2026-12-18T08:00:00',
        repeatRule: 'daily',
      })
    );
  });

  it('updates an existing task via updateTask', async () => {
    const original = makeTask({ id: 50, title: 'Old title', alarmOn: false });
    const updated = makeTask({ id: 50, title: 'Updated title', priority: 2, alarmOn: false });
    useTasksStore.setState({ tasks: [original], hydrated: true });

    jest.spyOn(repo, 'updateTaskRecord').mockResolvedValueOnce(updated);

    const res = await useTasksStore.getState().updateTask(50, {
      title: 'Updated title',
      dayChoice: 'today',
      timeHHMM: '18:00',
      priority: 2,
      alarmOn: false,
    });

    expect(res?.title).toBe('Updated title');
    expect(useTasksStore.getState().tasks[0]?.priority).toBe(2);
  });

  it('still saves task cleanly when alarm scheduling fails on a restricted device', async () => {
    const notifications = jest.requireMock('expo-notifications') as {
      scheduleNotificationAsync: jest.Mock;
    };
    notifications.scheduleNotificationAsync.mockRejectedValueOnce(new Error('Exact alarm blocked'));
    notifications.scheduleNotificationAsync.mockRejectedValueOnce(new Error('Notifications off'));

    const futureIso = new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 19);
    const createdTask = makeTask({
      id: 60,
      title: 'Alarm restricted task',
      dueAt: futureIso,
      alarmOn: true,
    });
    jest.spyOn(repo, 'createTaskRecord').mockResolvedValueOnce(createdTask);

    const saved = await useTasksStore.getState().addTask({
      title: 'Alarm restricted task',
      dayChoice: 'today',
      timeHHMM: '23:00',
      priority: 1,
      alarmOn: true,
    });

    expect(saved?.id).toBe(60);
    expect(useTasksStore.getState().tasks.some((t) => t.id === 60)).toBe(true);
    expect(useTasksStore.getState().error).toBeNull();
  });

  it('increments sheetSession on openAddSheet and clears state cleanly on closeAddSheet', () => {
    const initialSession = useTasksStore.getState().sheetSession;
    useTasksStore.getState().openAddSheet('tomorrow');
    expect(useTasksStore.getState().addSheetOpen).toBe(true);
    expect(useTasksStore.getState().addSheetDefaultDay).toBe('tomorrow');
    expect(useTasksStore.getState().sheetSession).toBe(initialSession + 1);

    useTasksStore.getState().closeAddSheet();
    expect(useTasksStore.getState().addSheetOpen).toBe(false);
    expect(useTasksStore.getState().editingTask).toBeNull();
  });
});
