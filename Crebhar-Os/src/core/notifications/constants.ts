import type { AlarmSoundMode } from '@/core/storage/preferences';

export const CHANNEL_REMINDERS = 'crebhar-reminders-v2';
export const CHANNEL_ALARMS = 'crebhar-alarms-v2';

export const CATEGORY_TASK_ALARM = 'crebhar-task-alarm';

export const ACTION_SNOOZE_10 = 'CREBHAR_SNOOZE_10';
export const ACTION_MARK_DONE = 'CREBHAR_MARK_DONE';

export const SNOOZE_MINUTES_DEFAULT = 10;

/**
 * Android notification channels are immutable after creation.
 * Encoding sound mode + vibration flag into the channel ID guarantees
 * user preference changes take effect immediately on Android 8+.
 */
export function resolveAlarmChannelId(soundMode: AlarmSoundMode, vibrate: boolean): string {
  const vib = vibrate ? 'vib' : 'novib';
  return `crebhar-alarm-${soundMode}-${vib}-v2`;
}

export function resolveReminderChannelId(vibrate: boolean): string {
  return vibrate ? 'crebhar-reminders-vib-v2' : 'crebhar-reminders-novib-v2';
}
