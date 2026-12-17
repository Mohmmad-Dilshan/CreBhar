export type RoutineBlock = 'Subah' | 'Dopahar' | 'Shaam' | 'Raat';
export type DbRoutineBlock = 'morning' | 'afternoon' | 'evening' | 'night';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatHeaderDate(date: Date = new Date()): string {
  const day = DAYS[date.getDay()] ?? '';
  const month = MONTHS[date.getMonth()] ?? '';
  return `${day}, ${date.getDate()} ${month}`;
}

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Subah bakhair';
  if (hour < 16) return 'Dopahar ka waqt';
  if (hour < 20) return 'Shaam ka plan';
  return 'Raat ka review';
}

export function getCurrentRoutineBlock(date: Date = new Date()): RoutineBlock {
  const hour = date.getHours();
  if (hour < 12) return 'Subah';
  if (hour < 16) return 'Dopahar';
  if (hour < 20) return 'Shaam';
  return 'Raat';
}

export function formatLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

export function addDaysToDate(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function normalizeTimeHHMM(raw: string): string {
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(raw.trim());
  if (!match) return '18:00';
  const hh = Math.max(0, Math.min(23, Number(match[1])));
  const mm = Math.max(0, Math.min(59, Number(match[2])));
  return `${pad2(hh)}:${pad2(mm)}`;
}

export function adjustTimeHHMM(timeHHMM: string, deltaMinutes: number): string {
  const normalized = normalizeTimeHHMM(timeHHMM);
  const [hhRaw, mmRaw] = normalized.split(':');
  const total = Number(hhRaw) * 60 + Number(mmRaw) + deltaMinutes;
  const wrapped = ((total % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(wrapped / 60))}:${pad2(wrapped % 60)}`;
}

export function buildLocalIsoDateTime(
  dayOffset: number,
  timeHHMM: string,
  referenceDate: Date = new Date()
): string {
  const target = addDaysToDate(referenceDate, dayOffset);
  const cleanTime = normalizeTimeHHMM(timeHHMM);
  return `${formatLocalDateKey(target)}T${cleanTime}:00`;
}

export function extractDateKeyFromIso(iso: string | null): string | null {
  if (!iso) return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(iso);
  return match?.[1] ?? null;
}

export function extractTimeFromIso(iso: string | null): string | null {
  if (!iso) return null;
  const match = /T(\d{2}:\d{2})/.exec(iso);
  return match?.[1] ?? null;
}

export function formatTime12h(timeHHMM: string): string {
  const normalized = normalizeTimeHHMM(timeHHMM);
  const [hhStr, mmStr] = normalized.split(':');
  const h = Number(hhStr);
  const m = Number(mmStr);
  const hour12 = h % 12 || 12;
  const suffix = h < 12 ? 'AM' : 'PM';
  return `${hour12}:${pad2(m)} ${suffix}`;
}

export function formatDayHeading(dateKey: string, referenceDate: Date = new Date()): string {
  const todayKey = formatLocalDateKey(referenceDate);
  if (dateKey === todayKey) return 'Aaj';
  const tomorrowKey = formatLocalDateKey(addDaysToDate(referenceDate, 1));
  if (dateKey === tomorrowKey) return 'Kal';
  const dayAfterKey = formatLocalDateKey(addDaysToDate(referenceDate, 2));
  if (dateKey === dayAfterKey) return 'Parso';

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return dateKey;
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return formatHeaderDate(parsed);
}

export function deriveRoutineBlockKey(timeHHMM: string | null): DbRoutineBlock | null {
  if (!timeHHMM) return null;
  const normalized = normalizeTimeHHMM(timeHHMM);
  const hh = Number(normalized.split(':')[0]);
  if (hh < 12) return 'morning';
  if (hh < 16) return 'afternoon';
  if (hh < 20) return 'evening';
  return 'night';
}

export function formatLocalIsoFromDate(date: Date): string {
  return `${formatLocalDateKey(date)}T${pad2(date.getHours())}:${pad2(date.getMinutes())}:00`;
}

export function parseLocalIsoDateTime(iso: string | null): Date | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6] ?? '0');
  const parsed = new Date(year, month, day, hour, minute, second, 0);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
