import { create } from 'zustand';

import {
  getNotificationPermissionInfo,
  initializeNotifications,
  openSystemAlarmSettings,
  requestNotificationPermission,
  scheduleTestAlarmNotification,
  type PermissionStatusKind,
} from '@/core/notifications';
import { loadAlarmOnboardingSeen, saveAlarmOnboardingSeen } from '@/core/storage/preferences';

export type AlarmModalMode = 'permission' | 'batteryGuide' | null;

interface RemindersState {
  permissionStatus: PermissionStatusKind;
  canAskAgain: boolean;
  onboardingSeen: boolean;
  modalMode: AlarmModalMode;
  initialized: boolean;

  initialize: () => Promise<void>;
  refreshPermission: () => Promise<PermissionStatusKind>;
  requestPermission: () => Promise<PermissionStatusKind>;
  promptIfNeeded: () => Promise<void>;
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
  modalMode: null,
  initialized: false,

  initialize: async () => {
    if (get().initialized) return;
    try {
      await initializeNotifications();
      const [perm, seen] = await Promise.all([
        getNotificationPermissionInfo(),
        loadAlarmOnboardingSeen(),
      ]);
      set({
        permissionStatus: perm.status,
        canAskAgain: perm.canAskAgain,
        onboardingSeen: seen,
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
    const id = await scheduleTestAlarmNotification(5);
    return id !== null;
  },
}));
