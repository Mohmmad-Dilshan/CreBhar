import {
  buildDailyBrief,
  DEFAULT_QUIET_HOURS,
  isWithinQuietHours,
  MAX_DAILY_NUDGES,
  resolveBriefKind,
} from '@/core/briefs';
import {
  DEFAULT_PACKING_ESSENTIALS,
  summarizeTripReadiness,
  type Trip,
  type TripItem,
} from '@/features/travel';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

describe('v1.5 Travel readiness & budget', () => {
  test('DEFAULT_PACKING_ESSENTIALS and summarizeTripReadiness track packing & expenses cleanly', () => {
    expect(DEFAULT_PACKING_ESSENTIALS.length).toBeGreaterThanOrEqual(5);
    const trip: Trip = {
      id: 1,
      workspaceId: 1,
      title: 'Pune Summit',
      destination: 'Pune',
      startDate: '2026-05-01',
      endDate: '2026-05-03',
      budgetPaise: 1_500_000, // ₹15,000
      notes: null,
      status: 'upcoming',
      createdAt: '2026-04-15',
    };
    const items: TripItem[] = [
      {
        id: 1,
        tripId: 1,
        kind: 'packing',
        title: 'ID',
        dayDate: null,
        done: true,
        documentId: null,
        sortOrder: 0,
      },
      {
        id: 2,
        tripId: 1,
        kind: 'packing',
        title: 'Charger',
        dayDate: null,
        done: false,
        documentId: null,
        sortOrder: 1,
      },
      {
        id: 3,
        tripId: 1,
        kind: 'ticket',
        title: 'Train PDF',
        dayDate: null,
        done: true,
        documentId: 9,
        sortOrder: 2,
      },
      {
        id: 4,
        tripId: 1,
        kind: 'itinerary',
        title: 'Check-in',
        dayDate: '2026-05-01',
        done: false,
        documentId: null,
        sortOrder: 3,
      },
    ];

    const s = summarizeTripReadiness(trip, items, 1_600_000);
    expect(s.packingDone).toBe(1);
    expect(s.packingTotal).toBe(2);
    expect(s.linkedTicketsCount).toBe(1);
    expect(s.itineraryCount).toBe(1);
    expect(s.overBudget).toBe(true);
    expect(s.remainingBudgetPaise).toBe(-100_000);
  });
});

describe('v1.7 Daily Briefs, Nudge Cap & Quiet Hours', () => {
  test('isWithinQuietHours handles midnight wrap cleanly', () => {
    const cfg = { enabled: true, startHour: 22, endHour: 7 };
    expect(isWithinQuietHours(new Date(2026, 3, 15, 23, 30), cfg)).toBe(true);
    expect(isWithinQuietHours(new Date(2026, 3, 15, 5, 15), cfg)).toBe(true);
    expect(isWithinQuietHours(new Date(2026, 3, 15, 14, 0), cfg)).toBe(false);
    expect(isWithinQuietHours(new Date(2026, 3, 15, 23, 30), { ...cfg, enabled: false })).toBe(
      false
    );
  });

  test('buildDailyBrief caps nudges at 3, prioritizes urgent alerts, and mutes in quiet hours', () => {
    // Daytime Wed 10 AM (not quiet hours) with 5 candidate nudges
    const dayBrief = buildDailyBrief({
      now: new Date(2026, 3, 15, 10, 0),
      quietHours: DEFAULT_QUIET_HOURS,
      pendingTodayCount: 4,
      doneTodayCount: 1,
      overdueCount: 2,
      pendingHabitsCount: 3,
      focusMinutesToday: 50,
      expiringDocsSoon: [
        { title: 'PAN', daysLeft: 5 },
        { title: 'DL', daysLeft: 12 },
      ],
      pendingReimbursementInr: '₹1,200',
      upcomingImportantDays: [
        { title: 'Mom Birthday', daysLeft: 1 },
        { title: 'Renewal', daysLeft: 2 },
      ],
    });

    expect(dayBrief.kind).toBe('morning');
    expect(dayBrief.quietHoursActive).toBe(false);
    expect(dayBrief.nudges).toHaveLength(MAX_DAILY_NUDGES);
    expect(dayBrief.nudges[0]?.id).toBe('overdue');

    // Late night 23:00 -> quiet hours active -> nudges suppressed, night kind active
    const nightBrief = buildDailyBrief({
      now: new Date(2026, 3, 15, 23, 0),
      quietHours: DEFAULT_QUIET_HOURS,
      pendingTodayCount: 2,
      doneTodayCount: 5,
      overdueCount: 1,
      pendingHabitsCount: 0,
      focusMinutesToday: 75,
      expiringDocsSoon: [{ title: 'PAN', daysLeft: 3 }],
      pendingReimbursementInr: null,
      upcomingImportantDays: [],
    });
    expect(nightBrief.kind).toBe('night');
    expect(nightBrief.quietHoursActive).toBe(true);
    expect(nightBrief.nudges).toHaveLength(0);

    // Sunday evening -> weekly brief
    expect(resolveBriefKind(new Date(2026, 3, 19, 18, 0))).toBe('weekly');
  });
});
