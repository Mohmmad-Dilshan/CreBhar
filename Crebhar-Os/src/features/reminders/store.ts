import { create } from 'zustand';

import {
  getNotificationPermissionInfo,
  initializeNotifications,
  openSystemAlarmSettings,
  requestNotificationPermission,
  scheduleTestAlarmNotification,
  type PermissionStatusKind,
} from '@/core/notifications';
import {
  loadAlarmOnboardingSeen,
  loadAlarmSoundMode,
  loadAlarmVibrationEnabled,
  saveAlarmOnboardingSeen,
  saveAlarmSoundMode,
  saveAlarmVibrationEnabled,
  type AlarmSoundMode,
} from '@/core/storage/preferences';

export type AlarmModalMode = 'permission' | 'batteryGuide' | null;

interface RemindersState {
  permissionStatus: PermissionStatusKind;
  canAskAgain: boolean;
  onboardingSeen: boolean;
  alarmVibration: boolean;
  alarmSoundMode: AlarmSoundMode;
  modalMode: AlarmModalMode;
  initialized: boolean;

  initialize: () => Promise<void>;
  refreshPermission: () => Promise<PermissionStatusKind>;
  requestPermission: () => Promise<PermissionStatusKind>;
  promptIfNeeded: () => Promise<void>;
  setAlarmVibration: (enabled: boolean) => Promise<void>;
  setAlarmSoundMode: (mode: AlarmSoundMode) => Promise<void>;
  openPermissionModal: () => void;
  openBatteryGuide: () => void;
  dismissModal: (markSeen?: boolean) => void;
  openPhoneSettings: () => Promise<void>;
  triggerTestNotification: () => Promise<boolean>;
}

export const useRemindersStore = create<RemindersState>((set, get) => ({
  permissionStatus: 'undetermined',
  canAskAgain: true,
  onboardingSeen: false,
  alarmVibration: false,
  alarmSoundMode: 'alarm',
  modalMode: null,
  initialized: false,

  initialize: async () => {
    if (get().initialized) return;
    try {
      const [soundMode, vibrate, seen] = await Promise.all([
        loadAlarmSoundMode(),
        loadAlarmVibrationEnabled(),
        loadAlarmOnboardingSeen(),
      ]);
      await initializeNotifications({ soundMode, vibrate });
      const perm = await getNotificationPermissionInfo();
      set({
        permissionStatus: perm.status,
        canAskAgain: perm.canAskAgain,
        onboardingSeen: seen,
        alarmSoundMode: soundMode,
        alarmVibration: vibrate,
        initialized: true,
      });
    } catch {
      set({ initialized: true });
    }
  },

  refreshPermission: async () => {
    try {
      const perm = await getNotificationPermissionInfo();
      set({ permissionStatus: perm.status, canAskAgain: perm.canAskAgain });
      return perm.status;
    } catch {
      return get().permissionStatus;
    }
  },

  requestPermission: async () => {
    const perm = await requestNotificationPermission();
    await saveAlarmOnboardingSeen(true);
    set({
      permissionStatus: perm.status,
      canAskAgain: perm.canAskAgain,
      onboardingSeen: true,
      modalMode: perm.status === 'granted' ? 'batteryGuide' : 'permission',
    });
    return perm.status;
  },

  promptIfNeeded: async () => {
    await get().initialize();
    const { permissionStatus, onboardingSeen } = get();
    if (permissionStatus !== 'granted' && !onboardingSeen) {
      set({ modalMode: 'permission' });
    }
  },

  setAlarmVibration: async (enabled) => {
    set({ alarmVibration: enabled });
    await saveAlarmVibrationEnabled(enabled);
    await initializeNotifications({ soundMode: get().alarmSoundMode, vibrate: enabled });
  },

  setAlarmSoundMode: async (mode) => {
    set({ alarmSoundMode: mode });
    await saveAlarmSoundMode(mode);
    await initializeNotifications({ soundMode: mode, vibrate: get().alarmVibration });
  },

  openPermissionModal: () => {
    set({ modalMode: 'permission' });
  },

  openBatteryGuide: () => {
    set({ modalMode: 'batteryGuide' });
  },

  dismissModal: (markSeen = true) => {
    if (markSeen) {
      void saveAlarmOnboardingSeen(true);
      set({ modalMode: null, onboardingSeen: true });
      return;
    }
    set({ modalMode: null });
  },

  openPhoneSettings: async () => {
    await openSystemAlarmSettings();
  },

  triggerTestNotification: async () => {
    const status = await get().refreshPermission();
    if (status !== 'granted') {
      const asked = await get().requestPermission();
      if (asked !== 'granted') return false;
    }
    await initializeNotifications({
      soundMode: get().alarmSoundMode,
      vibrate: get().alarmVibration,
    });
    const id = await scheduleTestAlarmNotification(5);
    return id !== null;
  },
}));
