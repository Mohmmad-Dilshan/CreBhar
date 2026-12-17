import type { FocusSession } from './types';

export function computeRemainingSeconds(
  endsAtMs: number | null,
  nowMs: number = Date.now()
): number {
  if (!endsAtMs) return 0;
  return Math.max(0, Math.ceil((endsAtMs - nowMs) / 1000));
}

export function formatFocusClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function summarizeFocusDay(
  sessions: readonly FocusSession[],
  dateKeyYYYYMMDD: string
): { completedCount: number; totalMinutes: number } {
  let completedCount = 0;
  let totalMinutes = 0;
  for (const s of sessions) {
    if (s.startedAt.slice(0, 10) !== dateKeyYYYYMMDD) continue;
    if (s.completed) completedCount += 1;
    totalMinutes += Math.max(0, s.actualMinutes);
  }
  return { completedCount, totalMinutes };
}
