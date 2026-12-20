import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AddTaskSheet } from '@/components/AddTaskSheet';
import { AlarmGuideModal } from '@/components/AlarmGuideModal';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SplashOverlay } from '@/components/SplashOverlay';
import { ToastBanner } from '@/components/ToastBanner';
import { useI18nStore } from '@/core/i18n';
import { useModuleTogglesStore } from '@/core/storage/moduleToggles';
import { loadHapticsEnabled } from '@/core/storage/preferences';
import { ThemeProvider, useTheme } from '@/core/theme';
import { setHapticsEnabledRuntime } from '@/core/utils/haptics';
import { useAgentStore } from '@/features/agent';
import { useChecklistsStore } from '@/features/checklists';
import { useFocusStore } from '@/features/focus';
import { useGoalsStore } from '@/features/goals';
import { useHabitsStore } from '@/features/habits';
import { useHomeStore } from '@/features/home';
import { useIdeasStore } from '@/features/ideas';
import { useMoneyStore } from '@/features/money';
import { useNotesStore } from '@/features/notes';
import { usePlannerStore } from '@/features/planner';
import { parseNotificationAction, useRemindersStore } from '@/features/reminders';
import { useStudyStore } from '@/features/study';
import { useTasksStore } from '@/features/tasks';
import { useTravelStore } from '@/features/travel';
import { useWorkStore } from '@/features/work';
import { useWorkspacesStore } from '@/features/workspaces';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { colors } = useTheme();
  const hydrateTasks = useTasksStore((s) => s.hydrate);
  const hydrateWorkspaces = useWorkspacesStore((s) => s.hydrate);
  const hydrateMoney = useMoneyStore((s) => s.hydrate);
  const hydratePlanner = usePlannerStore((s) => s.hydrate);
  const hydrateGoals = useGoalsStore((s) => s.hydrate);
  const hydrateIdeas = useIdeasStore((s) => s.hydrate);
  const hydrateNotes = useNotesStore((s) => s.hydrate);
  const hydrateChecklists = useChecklistsStore((s) => s.hydrate);
  const hydrateToggles = useModuleTogglesStore((s) => s.hydrate);
  const hydrateI18n = useI18nStore((s) => s.hydrate);
  const hydrateFocus = useFocusStore((s) => s.hydrate);
  const hydrateHabits = useHabitsStore((s) => s.hydrate);
  const hydrateStudy = useStudyStore((s) => s.hydrate);
  const hydrateWork = useWorkStore((s) => s.hydrate);
  const hydrateTravel = useTravelStore((s) => s.hydrate);
  const hydrateHome = useHomeStore((s) => s.hydrate);
  const hydrateAgent = useAgentStore((s) => s.hydrate);
  const snoozeTask = useTasksStore((s) => s.snoozeTask);
  const toggleTaskDone = useTasksStore((s) => s.toggleTaskDone);
  const initReminders = useRemindersStore((s) => s.initialize);

  const handleResponse = useCallback(
    (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const action = parseNotificationAction(
        response.actionIdentifier,
        response.notification.request.content.data as Record<string, unknown> | undefined
      );
      if (action.kind === 'snooze') {
        void snoozeTask(action.taskId, action.minutes);
      } else if (action.kind === 'done') {
        const existing = useTasksStore.getState().tasks.find((t) => t.id === action.taskId);
        if (existing && existing.doneAt === null) {
          void toggleTaskDone(action.taskId);
        }
      }
    },
    [snoozeTask, toggleTaskDone]
  );

  useEffect(() => {
    void loadHapticsEnabled().then(setHapticsEnabledRuntime);
    void initReminders();
    void hydrateTasks();
    void hydrateWorkspaces();
    void hydrateMoney();
    void hydratePlanner();
    void hydrateGoals();
    void hydrateIdeas();
    void hydrateNotes();
    void hydrateChecklists();
    void hydrateToggles();
    void hydrateI18n();
    void hydrateFocus();
    void hydrateHabits();
    void hydrateStudy();
    void hydrateWork();
    void hydrateTravel();
    void hydrateHome();
    void hydrateAgent();
  }, [
    hydrateAgent,
    hydrateChecklists,
    hydrateFocus,
    hydrateGoals,
    hydrateHabits,
    hydrateHome,
    hydrateIdeas,
    hydrateMoney,
    hydrateNotes,
    hydratePlanner,
    hydrateStudy,
    hydrateTasks,
    hydrateToggles,
    hydrateI18n,
    hydrateTravel,
    hydrateWork,
    hydrateWorkspaces,
    initReminders,
  ]);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    void Notifications.getLastNotificationResponseAsync().then(handleResponse);
    const subscription = Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => {
      subscription.remove();
    };
  }, [handleResponse]);

  return (
    <>
      <StatusBar style={colors.statusBarStyle} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="add"
          options={{
            presentation: 'transparentModal',
            animation: 'fade',
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="profile/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="vault/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="vault/print"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="money/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="goals/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="ideas/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="notes/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="checklists/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="dashboard/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="habits/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="stats/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="study/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="work/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="travel/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="home/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="focus/index"
          options={{
            animation: 'slide_from_right',
          }}
        />
      </Stack>
      <AddTaskSheet />
      <AlarmGuideModal />
      <ToastBanner />
      <SplashOverlay />
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <ThemeProvider>
            <RootNavigator />
          </ThemeProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
