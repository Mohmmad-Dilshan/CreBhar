import {
  computeRemainingSeconds,
  formatFocusClock,
  summarizeFocusDay,
  type FocusSession,
} from '@/features/focus';
import {
  buildLast7DaysHabitSeries,
  computeHabitStreak,
  findBestDayOfWeek,
  type Habit,
  type HabitLog,
} from '@/features/habits';
import {
  computeSubjectHoursProgress,
  sumWeeklyStudyMinutes,
  type StudySessionItem,
  type SubjectItem,
} from '@/features/study';
import { parseVoiceTranscript } from '@/features/voice/parser';
import { sumProjectMinutes, type WorkTimeEntry } from '@/features/work';

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date', DAILY: 'daily' },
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

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

describe('v1.1 Voice transcript parser & Focus timer math', () => {
  test('parses Hinglish voice task, focus timer, and quick expense into confirmable suggestions', () => {
    const ref = new Date(2026, 3, 15, 10, 0);
    const taskRes = parseVoiceTranscript('Kal subah 9 baje dentist alarm', ref);
    expect(taskRes.kind).toBe('task');
    expect(taskRes.taskSuggestion?.dayChoice).toBe('tomorrow');
    expect(taskRes.taskSuggestion?.timeHHMM).toBe('09:00');
    expect(taskRes.taskSuggestion?.alarmOn).toBe(true);

    const focusRes = parseVoiceTranscript('Focus 50 min');
    expect(focusRes.kind).toBe('focus');
    expect(focusRes.focusMinutes).toBe(50);

    const moneyRes = parseVoiceTranscript('Kharcha 250 chai samosa');
    expect(moneyRes.kind).toBe('money');
    expect(moneyRes.moneyAmountRupees).toBe(250);
    expect(moneyRes.moneyNote).toBe('chai samosa');
  });

  test('Focus timer computes remaining seconds safely from wall clock', () => {
    const startMs = 1_700_000_000_000;
    const endsAtMs = startMs + 25 * 60 * 1000;
    expect(computeRemainingSeconds(endsAtMs, startMs)).toBe(1500);
    expect(computeRemainingSeconds(endsAtMs, endsAtMs + 5000)).toBe(0);
    expect(formatFocusClock(1500)).toBe('25:00');
    expect(formatFocusClock(65)).toBe('01:05');

    const sessions: FocusSession[] = [
      {
        id: 1,
        workspaceId: 1,
        taskId: null,
        subjectId: null,
        mode: '25',
        plannedMinutes: 25,
        actualMinutes: 25,
        startedAt: '2026-04-15T10:00:00.000Z',
        endedAt: '2026-04-15T10:25:00.000Z',
        completed: true,
        note: null,
      },
      {
        id: 2,
        workspaceId: 1,
        taskId: null,
        subjectId: null,
        mode: '50',
        plannedMinutes: 50,
        actualMinutes: 40,
        startedAt: '2026-04-14T10:00:00.000Z',
        endedAt: '2026-04-14T10:40:00.000Z',
        completed: false,
        note: null,
      },
    ];
    expect(summarizeFocusDay(sessions, '2026-04-15')).toEqual({
      completedCount: 1,
      totalMinutes: 25,
    });
  });
});

describe('v1.2 Habits streaks & 7-day SVG series', () => {
  test('daily and weekday habit streaks compute current & best accurately', () => {
    const ref = new Date(2026, 3, 15); // Wed Apr 15, 2026
    const dailyHabit: Habit = {
      id: 1,
      workspaceId: 1,
      title: 'Water 3L',
      frequency: 'daily',
      reminderTime: null,
      color: '#0D9488',
      archived: false,
      createdAt: '2026-04-01',
    };
    const logs: HabitLog[] = [
      { id: 1, habitId: 1, date: '2026-04-13', done: true },
      { id: 2, habitId: 1, date: '2026-04-14', done: true },
      { id: 3, habitId: 1, date: '2026-04-15', done: true },
      { id: 4, habitId: 1, date: '2026-04-05', done: true },
    ];

    const dailyStreak = computeHabitStreak(dailyHabit, logs, ref);
    expect(dailyStreak.currentStreak).toBe(3);
    expect(dailyStreak.bestStreak).toBe(3);
    expect(dailyStreak.doneToday).toBe(true);

    // Weekdays habit skipping Sat Apr 11 & Sun Apr 12
    const weekdayHabit: Habit = {
      id: 2,
      workspaceId: 2,
      title: 'Standup Prep',
      frequency: 'weekdays',
      reminderTime: null,
      color: '#2563EB',
      archived: false,
      createdAt: '2026-04-01',
    };
    const wdLogs: HabitLog[] = [
      { id: 10, habitId: 2, date: '2026-04-10', done: true }, // Fri
      { id: 11, habitId: 2, date: '2026-04-13', done: true }, // Mon
      { id: 12, habitId: 2, date: '2026-04-14', done: true }, // Tue
    ];
    // On Wed Apr 15 (not checked today yet), streak counts backward Tue -> Mon -> Fri = 3
    expect(computeHabitStreak(weekdayHabit, wdLogs, ref).currentStreak).toBe(3);

    const series = buildLast7DaysHabitSeries([dailyHabit], logs, ref);
    expect(series).toHaveLength(7);
    expect(findBestDayOfWeek(series)?.completedCount).toBe(1);
  });
});

describe('v1.3 Study & v1.4 Work analytics', () => {
  test('computeSubjectHoursProgress & sumWeeklyStudyMinutes calculate exact percentages', () => {
    const sub: SubjectItem = {
      id: 1,
      workspaceId: 1,
      name: 'React Native',
      code: 'RN101',
      targetHours: 10,
      color: '#2563EB',
      archived: false,
    };
    const sessions: StudySessionItem[] = [
      {
        id: 1,
        subjectId: 1,
        durationMinutes: 150,
        date: '2026-04-12',
        topic: 'Nav',
        createdAt: '',
      },
      {
        id: 2,
        subjectId: 1,
        durationMinutes: 150,
        date: '2026-04-15',
        topic: 'SQL',
        createdAt: '',
      },
    ];
    const progress = computeSubjectHoursProgress(sub, sessions);
    expect(progress.loggedHours).toBe(5);
    expect(progress.percent).toBe(50);
    expect(sumWeeklyStudyMinutes(sessions, '2026-04-10', '2026-04-16')).toBe(300);
  });

  test('sumProjectMinutes totals tracked work minutes per project only', () => {
    const entries: WorkTimeEntry[] = [
      {
        id: 1,
        projectId: 10,
        workspaceId: 2,
        startedAt: '',
        endedAt: '',
        durationMinutes: 90,
        note: null,
      },
      {
        id: 2,
        projectId: 10,
        workspaceId: 2,
        startedAt: '',
        endedAt: '',
        durationMinutes: 45,
        note: null,
      },
      {
        id: 3,
        projectId: 11,
        workspaceId: 2,
        startedAt: '',
        endedAt: '',
        durationMinutes: 120,
        note: null,
      },
    ];
    expect(sumProjectMinutes(entries, 10)).toBe(135);
    expect(sumProjectMinutes(entries, 11)).toBe(120);
  });
});
