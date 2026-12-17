import { CalendarDays, Plus } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { TaskRow } from '@/components/TaskRow';
import { ThemeButton } from '@/components/ThemeButton';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';
import { partitionTasks, useTasksStore } from '@/features/tasks';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

export default function PlanScreen() {
  const { colors } = useTheme();
  const tasks = useTasksStore((s) => s.tasks);
  const toggleTaskDone = useTasksStore((s) => s.toggleTaskDone);
  const toggleTaskAlarm = useTasksStore((s) => s.toggleTaskAlarm);
  const snoozeTask = useTasksStore((s) => s.snoozeTask);
  const deleteTask = useTasksStore((s) => s.deleteTask);
  const openAddSheet = useTasksStore((s) => s.openAddSheet);
  const openEditSheet = useTasksStore((s) => s.openEditSheet);
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const expandedWorkspaceIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const { upcomingGroups } = useMemo(
    () => partitionTasks(tasks, new Date(), expandedWorkspaceIds),
    [expandedWorkspaceIds, tasks]
  );

  const totalUpcoming = useMemo(
    () =>
      upcomingGroups.reduce((acc, g) => acc + g.tasks.filter((t) => t.doneAt === null).length, 0),
    [upcomingGroups]
  );

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Aage ka plan</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Plan</Text>
          <Text style={[styles.subtitle, { color: colors.mute }]}>
            {totalUpcoming} aane wale kaam
          </Text>
        </View>
        <ThemeButton />
      </View>

      <WorkspaceSwitcher />

      {upcomingGroups.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <View style={[styles.iconBox, { backgroundColor: colors.accentTint }]}>
            <CalendarDays size={24} color={colors.accent} />
          </View>
          <Text style={[styles.cardTitle, { color: colors.ink }]}>Aage kuch nahi</Text>
          <Text style={[styles.cardBody, { color: colors.mute }]}>
            Kal ya Parso ke liye koi task add karo. v0.8 me yahin full Month Grid aur Important Days
            bhi judenge.
          </Text>

          <Pressable
            onPress={() => {
              void triggerLightHaptic();
              openAddSheet('tomorrow');
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.ctaButton,
              { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Plus size={18} color={colors.onAccent} strokeWidth={2.4} />
            <Text style={[styles.ctaText, { color: colors.onAccent }]}>Kal ke liye add karo</Text>
          </Pressable>
        </View>
      ) : (
        upcomingGroups.map((group) => (
          <View key={group.dateKey} style={styles.group}>
            <Text style={[styles.groupTitle, { color: colors.mute }]}>{group.title}</Text>
            {group.tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onToggleDone={(id) => void toggleTaskDone(id)}
                onDelete={(id) => void deleteTask(id)}
                onToggleAlarm={(id) => void toggleTaskAlarm(id)}
                onSnooze={(id) => void snoozeTask(id)}
                onPress={openEditSheet}
              />
            ))}
          </View>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: spacing.xl,
  },
  headerLeft: {
    flex: 1,
  },
  eyebrow: {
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
  group: {
    marginBottom: spacing.lg,
  },
  groupTitle: {
    ...typography.section,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.xl,
    gap: spacing.md,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    ...typography.title2,
  },
  cardBody: {
    ...typography.body,
  },
  ctaButton: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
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
});
