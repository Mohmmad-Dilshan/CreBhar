import AsyncStorage from '@react-native-async-storage/async-storage';

export const MAX_DAILY_NUDGES = 3;

export interface QuietHoursConfig {
  enabled: boolean;
  startHour: number; // e.g. 22 (10 PM)
  endHour: number; // e.g. 7 (7 AM)
}

export const DEFAULT_QUIET_HOURS: QuietHoursConfig = {
  enabled: true,
  startHour: 22,
  endHour: 7,
};

const QUIET_HOURS_KEY = 'crebhar.briefs.quiet_hours_v1';

export async function loadQuietHoursConfig(): Promise<QuietHoursConfig> {
  try {
    const raw = await AsyncStorage.getItem(QUIET_HOURS_KEY);
    if (!raw) return { ...DEFAULT_QUIET_HOURS };
    const p = JSON.parse(raw) as Partial<QuietHoursConfig>;
    return {
      enabled: typeof p.enabled === 'boolean' ? p.enabled : true,
      startHour: typeof p.startHour === 'number' ? p.startHour : 22,
      endHour: typeof p.endHour === 'number' ? p.endHour : 7,
    };
  } catch {
    return { ...DEFAULT_QUIET_HOURS };
  }
}

export async function saveQuietHoursConfig(config: QuietHoursConfig): Promise<void> {
  try {
    await AsyncStorage.setItem(QUIET_HOURS_KEY, JSON.stringify(config));
  } catch {
    // Non-fatal
  }
}

/**
 * Checks whether the current local hour falls inside quiet hours (supports midnight wrap).
 */
export function isWithinQuietHours(date: Date, config: QuietHoursConfig): boolean {
  if (!config.enabled) return false;
  const h = date.getHours();
  if (config.startHour === config.endHour) return false;
  if (config.startHour > config.endHour) {
    // Wraps midnight, e.g. 22..23 and 0..6
    return h >= config.startHour || h < config.endHour;
  }
  return h >= config.startHour && h < config.endHour;
}

export type BriefKind = 'morning' | 'night' | 'weekly';

export interface BriefNudge {
  id: string;
  priority: number; // lower = higher priority
  title: string;
  detail: string;
}

export interface DailyBriefInput {
  now: Date;
  quietHours: QuietHoursConfig;
  pendingTodayCount: number;
  doneTodayCount: number;
  overdueCount: number;
  pendingHabitsCount: number;
  focusMinutesToday: number;
  expiringDocsSoon: { title: string; daysLeft: number }[];
  pendingReimbursementInr: string | null;
  upcomingImportantDays: { title: string; daysLeft: number }[];
}

export interface DailyBriefOutput {
  kind: BriefKind;
  heading: string;
  summaryLine: string;
  bullets: string[];
  nudges: BriefNudge[];
  quietHoursActive: boolean;
}

export function resolveBriefKind(date: Date): BriefKind {
  const day = date.getDay();
  const h = date.getHours();
  if (day === 0 && h >= 17) return 'weekly';
  if (h >= 19) return 'night';
  return 'morning';
}

export function buildDailyBrief(input: DailyBriefInput): DailyBriefOutput {
  const kind = resolveBriefKind(input.now);
  const quietHoursActive = isWithinQuietHours(input.now, input.quietHours);

  const heading =
    kind === 'weekly'
      ? 'Hafte ka Weekly Brief'
      : kind === 'night'
        ? 'Raat ka Check-in Brief'
        : 'Subah ka Daily Brief';

  const summaryLine =
    kind === 'night'
      ? `Aaj ${input.doneTodayCount} tasks & ${input.focusMinutesToday}m focus poora hua · ${input.pendingTodayCount} baaki.`
      : `Aaj ${input.pendingTodayCount} tasks baaki, ${input.overdueCount} overdue, ${input.pendingHabitsCount} habits pending.`;

  const bullets: string[] = [
    `Tasks: ${input.pendingTodayCount} baaki · ${input.doneTodayCount} done`,
    `Focus aaj: ${input.focusMinutesToday} min`,
  ];
  if (input.pendingReimbursementInr) {
    bullets.push(`Pending reimbursement: ${input.pendingReimbursementInr}`);
  }
  if (input.upcomingImportantDays.length > 0) {
    const first = input.upcomingImportantDays[0]!;
    bullets.push(
      `Important day: ${first.title} (${first.daysLeft === 0 ? 'Aaj' : `${first.daysLeft}d`})`
    );
  }

  // Build prioritized nudges and strictly cap at MAX_DAILY_NUDGES (3) and mute in quiet hours
  const candidates: BriefNudge[] = [];
  if (input.overdueCount > 0) {
    candidates.push({
      id: 'overdue',
      priority: 1,
      title: `${input.overdueCount} overdue kaam`,
      detail: 'Sabse zaroori 1 kaam aaj reschedule ya finish karo.',
    });
  }
  for (const doc of input.expiringDocsSoon.slice(0, 2)) {
    candidates.push({
      id: `doc-${doc.title}`,
      priority: doc.daysLeft <= 7 ? 2 : 4,
      title: `${doc.title} expire ho raha hai`,
      detail: doc.daysLeft < 0 ? 'Already expired — Vault check karo' : `${doc.daysLeft} din baaki`,
    });
  }
  for (const imp of input.upcomingImportantDays.slice(0, 2)) {
    if (imp.daysLeft <= 3) {
      candidates.push({
        id: `imp-${imp.title}`,
        priority: 3,
        title: imp.title,
        detail: imp.daysLeft === 0 ? 'Aaj hi hai!' : `${imp.daysLeft} din me aa raha hai`,
      });
    }
  }
  if (input.pendingReimbursementInr) {
    candidates.push({
      id: 'reimburse',
      priority: 5,
      title: 'Office reimbursement baaki hai',
      detail: `${input.pendingReimbursementInr} claim settle karna mat bhulo.`,
    });
  }

  const nudges = quietHoursActive
    ? []
    : candidates.sort((a, b) => a.priority - b.priority).slice(0, MAX_DAILY_NUDGES);

  return {
    kind,
    heading,
    summaryLine,
    bullets,
    nudges,
    quietHoursActive,
  };
}
