import { ACTION_MARK_DONE, ACTION_SNOOZE_10, SNOOZE_MINUTES_DEFAULT } from '@/core/notifications';

export type ParsedNotificationAction =
  | { kind: 'snooze'; taskId: number; minutes: number }
  | { kind: 'done'; taskId: number }
  | { kind: 'open'; taskId: number }
  | { kind: 'ignore' };

export function parseNotificationAction(
  actionIdentifier: string,
  data: Record<string, unknown> | undefined
): ParsedNotificationAction {
  const rawTaskId = data?.taskId;
  const taskId = typeof rawTaskId === 'number' ? rawTaskId : Number(rawTaskId);
  if (!Number.isInteger(taskId) || taskId <= 0) {
    return { kind: 'ignore' };
  }

  if (actionIdentifier === ACTION_SNOOZE_10) {
    return { kind: 'snooze', taskId, minutes: SNOOZE_MINUTES_DEFAULT };
  }
  if (actionIdentifier === ACTION_MARK_DONE) {
    return { kind: 'done', taskId };
  }
  return { kind: 'open', taskId };
}
