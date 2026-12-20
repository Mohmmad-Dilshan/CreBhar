import {
  AndroidAudioContentType,
  AndroidAudioUsage,
  AndroidImportance,
  AndroidNotificationPriority,
  AndroidNotificationVisibility,
  cancelAllScheduledNotificationsAsync,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationCategoryAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type NotificationContentInput,
} from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import {
  loadAlarmSoundMode,
  loadAlarmVibrationEnabled,
  type AlarmSoundMode,
} from '@/core/storage/preferences';
import { parseLocalIsoDateTime } from '@/core/utils/date';

import {
  ACTION_MARK_DONE,
  ACTION_SNOOZE_10,
  CATEGORY_TASK_ALARM,
  resolveAlarmChannelId,
  resolveReminderChannelId,
} from './constants';

export type PermissionStatusKind = 'granted' | 'denied' | 'undetermined';

export interface NotificationPermissionInfo {
  status: PermissionStatusKind;
  canAskAgain: boolean;
}

export interface SchedulableTaskLike {
  id: number;
  title: string;
  notes: string | null;
  dueAt: string | null;
  alarmOn: boolean;
  doneAt: string | null;
  notifId: string | null;
}

let initialized = false;
let currentSoundMode: AlarmSoundMode = 'alarm';
let currentVibrate = false;

async function ensureAndroidChannels(
  soundMode: AlarmSoundMode,
  vibrate: boolean
): Promise<{ alarmChannelId: string; reminderChannelId: string }> {
  const alarmChannelId = resolveAlarmChannelId(soundMode, vibrate);
  const reminderChannelId = resolveReminderChannelId(vibrate);

  if (Platform.OS !== 'android') {
    return { alarmChannelId, reminderChannelId };
  }

  try {
    await setNotificationChannelAsync(reminderChannelId, {
      name: vibrate ? 'Task Reminders (Vibrate)' : 'Task Reminders',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      enableVibrate: vibrate,
      ...(vibrate ? { vibrationPattern: [0, 220, 140, 220] } : {}),
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    });

    await setNotificationChannelAsync(alarmChannelId, {
      name:
        soundMode === 'silent'
          ? 'Task Alarms (Silent Visual)'
          : soundMode === 'gentle'
            ? 'Task Alarms (Gentle)'
            : 'Task Alarms (Exact)',
      importance: soundMode === 'silent' ? AndroidImportance.HIGH : AndroidImportance.MAX,
      sound: soundMode === 'silent' ? null : 'default',
      bypassDnd: soundMode === 'alarm',
      enableVibrate: vibrate,
      ...(vibrate ? { vibrationPattern: [0, 450, 250, 450] } : {}),
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
      ...(soundMode === 'silent'
        ? {}
        : {
            audioAttributes: {
              usage:
                soundMode === 'alarm'
                  ? AndroidAudioUsage.ALARM
                  : AndroidAudioUsage.NOTIFICATION_EVENT,
              contentType: AndroidAudioContentType.SONIFICATION,
            },
          }),
    });
  } catch {
    // Ignore OEM notification channel setup errors
  }

  return { alarmChannelId, reminderChannelId };
}

export async function initializeNotifications(opts?: {
  soundMode?: AlarmSoundMode;
  vibrate?: boolean;
}): Promise<void> {
  if (Platform.OS === 'web') return;

  currentSoundMode = opts?.soundMode ?? (await loadAlarmSoundMode());
  currentVibrate = opts?.vibrate ?? (await loadAlarmVibrationEnabled());

  if (!initialized) {
    setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: currentSoundMode !== 'silent',
        shouldSetBadge: false,
        priority: AndroidNotificationPriority.MAX,
      }),
    });
    initialized = true;
  }

  await ensureAndroidChannels(currentSoundMode, currentVibrate);

  try {
    await setNotificationCategoryAsync(CATEGORY_TASK_ALARM, [
      {
        identifier: ACTION_SNOOZE_10,
        buttonTitle: 'Snooze 10m',
        options: { opensAppToForeground: true },
      },
      {
        identifier: ACTION_MARK_DONE,
        buttonTitle: 'Mark Done',
        options: { opensAppToForeground: true },
      },
    ]);
  } catch {
    // Ignore notification category errors on restricted devices
  }
}

export async function getNotificationPermissionInfo(): Promise<NotificationPermissionInfo> {
  if (Platform.OS === 'web') {
    return { status: 'denied', canAskAgain: false };
  }
  const settings = await getPermissionsAsync();
  const status: PermissionStatusKind =
    settings.status === 'granted'
      ? 'granted'
      : settings.status === 'denied'
        ? 'denied'
        : 'undetermined';
  return {
    status,
    canAskAgain: settings.canAskAgain ?? true,
  };
}

export async function requestNotificationPermission(): Promise<NotificationPermissionInfo> {
  if (Platform.OS === 'web') {
    return { status: 'denied', canAskAgain: false };
  }
  await initializeNotifications();
  const settings = await requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowSound: true,
      allowBadge: false,
    },
  });
  const status: PermissionStatusKind =
    settings.status === 'granted'
      ? 'granted'
      : settings.status === 'denied'
        ? 'denied'
        : 'undetermined';
  return {
    status,
    canAskAgain: settings.canAskAgain ?? true,
  };
}

async function scheduleDateNotification(params: {
  title: string;
  body: string;
  triggerDate: Date;
  taskId: number;
}): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  const { title, body, triggerDate, taskId } = params;
  if (triggerDate.getTime() <= Date.now() + 1500) {
    return null;
  }

  await initializeNotifications();
  const alarmChannelId = resolveAlarmChannelId(currentSoundMode, currentVibrate);

  const content: NotificationContentInput = {
    title,
    body,
    sound: currentSoundMode === 'silent' ? undefined : 'default',
    priority: AndroidNotificationPriority.MAX,
    categoryIdentifier: CATEGORY_TASK_ALARM,
    data: { taskId },
  };

  try {
    return await scheduleNotificationAsync({
      content,
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        channelId: alarmChannelId,
        delivery: 'alarmClock',
      },
    });
  } catch {
    // Fallback to bestEffort if device restricts SCHEDULE_EXACT_ALARM
    try {
      return await scheduleNotificationAsync({
        content,
        trigger: {
          type: SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
          channelId: alarmChannelId,
          delivery: 'bestEffort',
        },
      });
    } catch {
      return null;
    }
  }
}

export async function scheduleTaskAlarm(
  task: SchedulableTaskLike,
  nowMs: number = Date.now()
): Promise<string | null> {
  if (!task.alarmOn || task.doneAt !== null || !task.dueAt) {
    return null;
  }
  const triggerDate = parseLocalIsoDateTime(task.dueAt);
  if (!triggerDate || triggerDate.getTime() <= nowMs + 1500) {
    return null;
  }

  return scheduleDateNotification({
    title: task.title,
    body: task.notes?.trim() ? task.notes.trim() : 'Crebhar task alarm — tap karke dekho',
    triggerDate,
    taskId: task.id,
  });
}

export async function cancelTaskAlarm(notifId: string | null): Promise<void> {
  if (!notifId || Platform.OS === 'web') return;
  try {
    await cancelScheduledNotificationAsync(notifId);
  } catch {
    // Notification may already be fired or cleared by OS
  }
}

export async function scheduleTestAlarmNotification(secondsFromNow = 5): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  await initializeNotifications();
  const triggerDate = new Date(Date.now() + Math.max(3, secondsFromNow) * 1000);
  return scheduleDateNotification({
    title: 'Crebhar Alarm Test',
    body: 'Badhiya! Phone pe alarm notifications sahi kaam kar rahi hain.',
    triggerDate,
    taskId: 0,
  });
}

export async function rescheduleAllTaskAlarms(
  tasks: readonly SchedulableTaskLike[],
  persistNotifId: (taskId: number, notifId: string | null) => Promise<void>,
  nowMs: number = Date.now()
): Promise<number> {
  if (Platform.OS === 'web') return 0;

  await initializeNotifications();
  try {
    await cancelAllScheduledNotificationsAsync();
  } catch {
    // Continue rescheduling even if clear fails
  }

  let scheduledCount = 0;
  for (const task of tasks) {
    const nextId = await scheduleTaskAlarm(task, nowMs);
    if (nextId) {
      scheduledCount += 1;
    }
    if (nextId !== task.notifId) {
      await persistNotifId(task.id, nextId);
    }
  }

  return scheduledCount;
}

export async function openSystemAlarmSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // Ignore on platforms that block settings intent
  }
}

/**
 * Schedules 60 / 30 / 7 day local expiry notifications for a Vault document.
 * Privacy rule: only document title and days remaining are included (never ID numbers).
 */
export async function scheduleDocumentExpiryAlerts(params: {
  docId: number;
  title: string;
  expiryDate: string | null;
  nowMs?: number;
}): Promise<string[]> {
  if (Platform.OS === 'web' || !params.expiryDate) return [];

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(params.expiryDate.trim());
  if (!match) return [];

  const expYear = Number(match[1]);
  const expMonth = Number(match[2]) - 1;
  const expDay = Number(match[3]);
  const nowMs = params.nowMs ?? Date.now();
  const thresholds = [60, 30, 7] as const;
  const ids: string[] = [];

  await initializeNotifications();

  for (const daysBefore of thresholds) {
    const triggerDate = new Date(expYear, expMonth, expDay - daysBefore, 9, 0, 0, 0);
    if (triggerDate.getTime() <= nowMs + 1500) continue;

    try {
      const id = await scheduleNotificationAsync({
        content: {
          title: `${params.title} expire hone wala hai`,
          body: `${daysBefore} din me expiry (${params.expiryDate}). Samay pe renew kar lo.`,
          sound: 'default',
          priority: AndroidNotificationPriority.HIGH,
          data: { docId: params.docId },
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
          channelId: resolveReminderChannelId(currentVibrate),
          delivery: 'bestEffort',
        },
      });
      ids.push(id);
    } catch {
      // Best-effort scheduling
    }
  }

  return ids;
}

export async function schedule30DayBackupReminder(
  nowMs: number = Date.now()
): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  await initializeNotifications();
  const triggerDate = new Date(nowMs + 30 * 24 * 60 * 60 * 1000);
  try {
    return await scheduleNotificationAsync({
      content: {
        title: 'Crebhar Backup Reminder',
        body: 'Aakhri encrypted backup ko 30 din ho gaye — Settings me jaake naya backup le lo.',
        sound: 'default',
        priority: AndroidNotificationPriority.DEFAULT,
        data: { kind: 'backup_reminder' },
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        channelId: resolveReminderChannelId(currentVibrate),
        delivery: 'bestEffort',
      },
    });
  } catch {
    return null;
  }
}

export async function scheduleOneShotReminderNotification(params: {
  title: string;
  body: string;
  triggerDate: Date;
  data?: Record<string, unknown>;
  exact?: boolean;
  nowMs?: number;
}): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  const nowMs = params.nowMs ?? Date.now();
  if (params.triggerDate.getTime() <= nowMs + 1500) {
    return null;
  }
  await initializeNotifications();
  const content: NotificationContentInput = {
    title: params.title,
    body: params.body,
    sound: 'default',
    priority: params.exact ? AndroidNotificationPriority.MAX : AndroidNotificationPriority.HIGH,
    data: params.data,
  };
  try {
    return await scheduleNotificationAsync({
      content,
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: params.triggerDate,
        channelId: params.exact
          ? resolveAlarmChannelId(currentSoundMode, currentVibrate)
          : resolveReminderChannelId(currentVibrate),
        delivery: params.exact ? 'alarmClock' : 'bestEffort',
      },
    });
  } catch {
    try {
      return await scheduleNotificationAsync({
        content,
        trigger: {
          type: SchedulableTriggerInputTypes.DATE,
          date: params.triggerDate,
          channelId: resolveReminderChannelId(currentVibrate),
          delivery: 'bestEffort',
        },
      });
    } catch {
      return null;
    }
  }
}

export async function cancelNotificationById(notifId: string | null): Promise<void> {
  if (!notifId || Platform.OS === 'web') return;
  try {
    await cancelScheduledNotificationAsync(notifId);
  } catch {
    // Ignore stale notification ID
  }
}

export async function scheduleDailyNightReviewNotification(params: {
  hour: number;
  minute: number;
}): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  await initializeNotifications();
  const safeHour = Math.max(0, Math.min(23, Math.trunc(params.hour)));
  const safeMin = Math.max(0, Math.min(59, Math.trunc(params.minute)));
  try {
    return await scheduleNotificationAsync({
      content: {
        title: 'Crebhar Raat ka Review',
        body: 'Aaj ki habits check karo aur kal ke Top 3 kaam dekh lo!',
        sound: 'default',
        priority: AndroidNotificationPriority.HIGH,
        data: { kind: 'night_review' },
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour: safeHour,
        minute: safeMin,
        channelId: resolveReminderChannelId(currentVibrate),
        delivery: 'bestEffort',
      },
    });
  } catch {
    return null;
  }
}
