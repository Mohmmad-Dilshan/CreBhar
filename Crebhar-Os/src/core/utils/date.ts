export type RoutineBlock = 'Subah' | 'Dopahar' | 'Shaam' | 'Raat';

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
