import * as Notifications from 'expo-notifications';

import {
  ACTION_MARK_DONE,
  ACTION_SNOOZE_10,
  resolveAlarmChannelId,
  rescheduleAllTaskAlarms,
  scheduleTaskAlarm,
  SNOOZE_MINUTES_DEFAULT,
} from '../src/core/notifications';
import { parseNotificationAction } from '../src/features/reminders';
import { useTasksStore, type Task } from '../src/features/tasks';
import * as repo from '../src/features/tasks/repository';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: {
    DATE: 'date',
  },
  AndroidImportance: {
    HIGH: 6,
    MAX: 7,
  },
  AndroidNotificationPriority: {
    MAX: 'max',
  },
  AndroidNotificationVisibility: {
    PUBLIC: 1,
  },
  AndroidAudioUsage: {
    ALARM: 4,
  },
  AndroidAudioContentType: {
    SONIFICATION: 4,
  },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  setNotificationCategoryAsync: jest.fn(async () => ({ identifier: 'cat', actions: [] })),
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted', canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted', canAskAgain: true })),
  scheduleNotificationAsync: jest.fn(async () => 'notif-101'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
}));

function makeFutureLocalIso(minutesAhead: number): string {
  const d = new Date(Date.now() + minutesAhead * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}

function makeTask(overrides: Partial<Task> & { id: number; title: string }): Task {
  return {
    notes: null,
    dueAt: makeFutureLocalIso(30),
    block: 'evening',
    priority: 1,
    repeatRule: null,
    alarmOn: true,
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

describe('notification actions parser', () => {
  it('parses snooze, mark done, default tap, and invalid payloads', () => {
    expect(parseNotificationAction(ACTION_SNOOZE_10, { taskId: 42 })).toEqual({
      kind: 'snooze',
      taskId: 42,
      minutes: SNOOZE_MINUTES_DEFAULT,
    });
    expect(parseNotificationAction(ACTION_MARK_DONE, { taskId: '7' })).toEqual({
      kind: 'done',
      taskId: 7,
    });
    expect(parseNotificationAction('default', { taskId: 12 })).toEqual({
      kind: 'open',
      taskId: 12,
    });
    expect(parseNotificationAction(ACTION_SNOOZE_10, { taskId: 0 })).toEqual({
      kind: 'ignore',
    });
    expect(parseNotificationAction(ACTION_SNOOZE_10, undefined)).toEqual({
      kind: 'ignore',
    });
  });
});

describe('exact alarm scheduler and boot rescheduler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('skips completed, alarm-off, undated, and past tasks', async () => {
    const pastIso = makeFutureLocalIso(-30);
    expect(await scheduleTaskAlarm(makeTask({ id: 1, title: 'Off', alarmOn: false }))).toBeNull();
    expect(
      await scheduleTaskAlarm(
        makeTask({ id: 2, title: 'Done', doneAt: '2026-12-17T09:00:00.000Z' })
      )
    ).toBeNull();
    expect(await scheduleTaskAlarm(makeTask({ id: 3, title: 'No date', dueAt: null }))).toBeNull();
    expect(await scheduleTaskAlarm(makeTask({ id: 4, title: 'Past', dueAt: pastIso }))).toBeNull();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('schedules future alarm using alarmClock delivery and falls back to bestEffort if restricted', async () => {
    const spy = Notifications.scheduleNotificationAsync as jest.Mock;
    spy.mockResolvedValueOnce('notif-exact');

    const id = await scheduleTaskAlarm(makeTask({ id: 5, title: 'Bijli bill' }));
    expect(id).toBe('notif-exact');
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        trigger: expect.objectContaining({
          channelId: resolveAlarmChannelId('alarm', false),
          delivery: 'alarmClock',
        }),
      })
    );

    spy.mockRejectedValueOnce(new Error('EXACT_ALARM_DENIED')).mockResolvedValueOnce('notif-best');
    const fallbackId = await scheduleTaskAlarm(makeTask({ id: 6, title: 'Fallback test' }));
    expect(fallbackId).toBe('notif-best');
    expect(spy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        trigger: expect.objectContaining({
          delivery: 'bestEffort',
        }),
      })
    );
  });

  it('reschedules active tasks on startup/reboot and clears stale notifIds', async () => {
    const spy = Notifications.scheduleNotificationAsync as jest.Mock;
    spy.mockResolvedValueOnce('fresh-id');

    const persisted: { id: number; notifId: string | null }[] = [];
    const tasksList = [
      makeTask({ id: 1, title: 'Future active', notifId: 'old-id', alarmOn: true }),
      makeTask({
        id: 2,
        title: 'Completed task',
        doneAt: '2026-12-17T09:00:00.000Z',
        notifId: 'stale-done-id',
      }),
    ];

    const count = await rescheduleAllTaskAlarms(tasksList, async (id, notifId) => {
      persisted.push({ id, notifId });
    });

    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(count).toBe(1);
    expect(persisted).toEqual([
      { id: 1, notifId: 'fresh-id' },
      { id: 2, notifId: null },
    ]);
  });
});

describe('useTasksStore alarm toggle and 10 min snooze', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    useTasksStore.setState({
      tasks: [],
      hydrated: true,
      loading: false,
      error: null,
      lastDeleted: null,
      toast: null,
      addSheetOpen: false,
      addSheetDefaultDay: 'today',
    });
  });

  it('toggles per-task alarm ON/OFF and cancels/schedules notification', async () => {
    const task = makeTask({ id: 30, title: 'Meeting', alarmOn: false, notifId: null });
    useTasksStore.setState({ tasks: [task] });

    const scheduleMock = Notifications.scheduleNotificationAsync as jest.Mock;
    scheduleMock.mockResolvedValueOnce('notif-on-30');
    const updateSpy = jest
      .spyOn(repo, 'updateTaskAlarmFields')
      .mockResolvedValueOnce({ ...task, alarmOn: true, notifId: 'notif-on-30' })
      .mockResolvedValueOnce({ ...task, alarmOn: false, notifId: null });

    const first = await useTasksStore.getState().toggleTaskAlarm(30);
    expect(first).toBe(true);
    expect(useTasksStore.getState().tasks[0]?.notifId).toBe('notif-on-30');

    const second = await useTasksStore.getState().toggleTaskAlarm(30);
    expect(second).toBe(false);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('notif-on-30');
    expect(updateSpy).toHaveBeenCalledTimes(2);
  });

  it('snoozes a task by 10 minutes and schedules a new alarm', async () => {
    const task = makeTask({ id: 31, title: 'Medicine', alarmOn: true, notifId: 'old-31' });
    useTasksStore.setState({ tasks: [task] });

    (Notifications.scheduleNotificationAsync as jest.Mock).mockResolvedValueOnce('snooze-31');
    const updateSpy = jest
      .spyOn(repo, 'updateTaskAlarmFields')
      .mockImplementation(async (_id, fields) => ({
        ...task,
        alarmOn: fields.alarmOn,
        notifId: fields.notifId,
        dueAt: fields.dueAt ?? task.dueAt,
        block: fields.block ?? task.block,
      }));

    const updated = await useTasksStore.getState().snoozeTask(31, 10);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('old-31');
    expect(updated?.notifId).toBe('snooze-31');
    expect(updated?.alarmOn).toBe(true);
    expect(updateSpy).toHaveBeenCalledTimes(1);
  });
});
