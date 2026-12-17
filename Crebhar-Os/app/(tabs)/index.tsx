import { AlertCircle, CheckCircle2, Plus } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ProgressRing } from '@/components/ProgressRing';
import { ScreenContainer } from '@/components/ScreenContainer';
import { TaskRow } from '@/components/TaskRow';
import { ThemeButton } from '@/components/ThemeButton';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { formatHeaderDate, getGreeting } from '@/core/utils/date';
import { triggerLightHaptic } from '@/core/utils/haptics';
import { partitionTasks, useTasksStore } from '@/features/tasks';

export default function TodayScreen() {
  const { colors } = useTheme();
  const tasks = useTasksStore((s) => s.tasks);
  const hydrated = useTasksStore((s) => s.hydrated);
  const error = useTasksStore((s) => s.error);
  const toggleTaskDone = useTasksStore((s) => s.toggleTaskDone);
  const toggleTaskAlarm = useTasksStore((s) => s.toggleTaskAlarm);
  const snoozeTask = useTasksStore((s) => s.snoozeTask);
  const deleteTask = useTasksStore((s) => s.deleteTask);
  const openAddSheet = useTasksStore((s) => s.openAddSheet);
  const clearError = useTasksStore((s) => s.clearError);

  const dateLabel = formatHeaderDate();
  const greeting = getGreeting();

  const { overdueTasks, todayTasks, todayPendingCount, todayDoneCount, todayProgress } = useMemo(
    () => partitionTasks(tasks),
    [tasks]
  );

  const pendingToday = useMemo(() => todayTasks.filter((t) => t.doneAt === null), [todayTasks]);
  const doneToday = useMemo(() => todayTasks.filter((t) => t.doneAt !== null), [todayTasks]);

  const hasAnyTodayOrOverdue = overdueTasks.length > 0 || todayTasks.length > 0;

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.dateText, { color: colors.mute }]}>
            {dateLabel} · {greeting}
          </Text>
          <Text style={[styles.title, { color: colors.ink }]}>Aaj</Text>
          <Text style={[styles.subtitle, { color: colors.mute }]}>
            {todayPendingCount} baaki, {todayDoneCount} ho gaye
          </Text>
        </View>

        <View style={styles.headerActions}>
          <ThemeButton />
          <ProgressRing progress={todayProgress} />
        </View>
      </View>

      {error ? (
        <Pressable
          onPress={clearError}
          style={[styles.errorBanner, { backgroundColor: colors.card, borderColor: colors.bad }]}
        >
          <AlertCircle size={18} color={colors.bad} />
          <Text style={[styles.errorText, { color: colors.bad }]}>{error}</Text>
        </Pressable>
      ) : null}

      {!hydrated ? (
        <View
          style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.line }]}
        >
          <Text style={[styles.emptySub, { color: colors.mute }]}>Tasks load ho rahe hain...</Text>
        </View>
      ) : !hasAnyTodayOrOverdue ? (
        <View
          style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.line }]}
        >
          <CheckCircle2 size={30} color={colors.ok} />
          <Text style={[styles.emptyTitle, { color: colors.ink }]}>Sab saaf</Text>
          <Text style={[styles.emptySub, { color: colors.mute }]}>
            Plus dabake naya kaam jodo. Har task local SQLite me turant save hoga.
          </Text>

          <Pressable
            onPress={() => {
              void triggerLightHaptic();
              openAddSheet('today');
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.ctaButton,
              { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Plus size={18} color={colors.onAccent} strokeWidth={2.4} />
            <Text style={[styles.ctaText, { color: colors.onAccent }]}>Pehla task jodo</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {overdueTasks.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.bad }]}>
                Pichhla baaki ({overdueTasks.length})
              </Text>
              {overdueTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onToggleDone={(id) => void toggleTaskDone(id)}
                  onDelete={(id) => void deleteTask(id)}
                  onToggleAlarm={(id) => void toggleTaskAlarm(id)}
                  onSnooze={(id) => void snoozeTask(id)}
                />
              ))}
            </View>
          ) : null}

          {pendingToday.length > 0 ? (
            <View style={styles.section}>
              {overdueTasks.length > 0 ? (
                <Text style={[styles.sectionTitle, { color: colors.mute }]}>Aaj ke kaam</Text>
              ) : null}
              {pendingToday.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onToggleDone={(id) => void toggleTaskDone(id)}
                  onDelete={(id) => void deleteTask(id)}
                  onToggleAlarm={(id) => void toggleTaskAlarm(id)}
                  onSnooze={(id) => void snoozeTask(id)}
                />
              ))}
            </View>
          ) : null}

          {doneToday.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.mute }]}>
                Ho gaye ({doneToday.length})
              </Text>
              {doneToday.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onToggleDone={(id) => void toggleTaskDone(id)}
                  onDelete={(id) => void deleteTask(id)}
                />
              ))}
            </View>
          ) : null}

          <Text style={[styles.swipeHint, { color: colors.mute }]}>
            Right swipe se done, left swipe se delete
          </Text>
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  dateText: {
    ...typography.caption,
  },
  title: {
    ...typography.largeTitle,
    marginTop: 2,
  },
  subtitle: {
    ...typography.caption,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  errorBanner: {
    borderRadius: radius.sm,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  errorText: {
    ...typography.caption,
    fontWeight: '600',
    flex: 1,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.section,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  emptyCard: {
    marginTop: spacing.md,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyTitle: {
    ...typography.title2,
    marginTop: spacing.xs,
  },
  emptySub: {
    ...typography.body,
    textAlign: 'center',
  },
  ctaButton: {
    marginTop: spacing.sm,
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  ctaText: {
    ...typography.bodyStrong,
  },
  swipeHint: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
