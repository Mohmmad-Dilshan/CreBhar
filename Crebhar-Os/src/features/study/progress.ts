import type { StudySessionItem, SubjectItem } from './types';

export function computeSubjectHoursProgress(
  subject: SubjectItem,
  sessions: readonly StudySessionItem[]
): { loggedMinutes: number; loggedHours: number; targetHours: number; percent: number } {
  const loggedMinutes = sessions
    .filter((s) => s.subjectId === subject.id)
    .reduce((acc, s) => acc + Math.max(0, s.durationMinutes), 0);
  const loggedHours = Math.round((loggedMinutes / 60) * 10) / 10;
  const targetHours = Math.max(1, subject.targetHours);
  const percent = Math.max(0, Math.min(100, Math.round((loggedHours / targetHours) * 100)));
  return { loggedMinutes, loggedHours, targetHours, percent };
}

export function sumWeeklyStudyMinutes(
  sessions: readonly StudySessionItem[],
  startDateYYYYMMDD: string,
  endDateYYYYMMDD: string
): number {
  return sessions
    .filter((s) => s.date >= startDateYYYYMMDD && s.date <= endDateYYYYMMDD)
    .reduce((acc, s) => acc + Math.max(0, s.durationMinutes), 0);
}
