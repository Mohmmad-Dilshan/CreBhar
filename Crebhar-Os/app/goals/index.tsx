import { useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2, Circle, Plus, Target, Trash2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';
import {
  computeGoalProgress,
  filterGoalsByWorkspaces,
  useGoalsStore,
  type GoalStatus,
} from '@/features/goals';
import { useTasksStore } from '@/features/tasks';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

export default function GoalsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const goals = useGoalsStore((s) => s.goals);
  const milestones = useGoalsStore((s) => s.milestones);
  const addGoal = useGoalsStore((s) => s.addGoal);
  const setGoalValue = useGoalsStore((s) => s.setGoalValue);
  const setGoalStatus = useGoalsStore((s) => s.setGoalStatus);
  const deleteGoal = useGoalsStore((s) => s.deleteGoal);
  const addMilestone = useGoalsStore((s) => s.addMilestone);
  const toggleMilestone = useGoalsStore((s) => s.toggleMilestone);
  const deleteMilestone = useGoalsStore((s) => s.deleteMilestone);

  const tasks = useTasksStore((s) => s.tasks);
  const addTask = useTasksStore((s) => s.addTask);
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState('%');
  const [targetStr, setTargetStr] = useState('100');
  const [deadline, setDeadline] = useState('');
  const [milestoneInputs, setMilestoneInputs] = useState<Record<number, string>>({});
  const [taskInputs, setTaskInputs] = useState<Record<number, string>>({});

  const expandedIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const activeWriteWsId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => !w.archived)?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  const scopedGoals = useMemo(
    () => filterGoalsByWorkspaces(goals, expandedIds),
    [expandedIds, goals]
  );

  const handleCreateGoal = async () => {
    try {
      const targetValue = Number(targetStr);
      await addGoal({
        workspaceId: activeWriteWsId,
        title,
        description,
        unit: unit.trim() || '%',
        targetValue:
          Number.isFinite(targetValue) && targetValue > 0 ? Math.round(targetValue) : 100,
        deadline: deadline.trim() ? deadline.trim() : null,
      });
      setTitle('');
      setDescription('');
      setTargetStr('100');
      setDeadline('');
      setCreateOpen(false);
    } catch (err) {
      Alert.alert('Goal', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  const handleCycleStatus = (goalId: number, current: GoalStatus) => {
    const next: GoalStatus =
      current === 'active' ? 'done' : current === 'done' ? 'paused' : 'active';
    void setGoalStatus(goalId, next);
  };

  const handleAddMilestone = async (goalId: number) => {
    const text = (milestoneInputs[goalId] ?? '').trim();
    if (!text) return;
    await addMilestone({ goalId, title: text });
    setMilestoneInputs((prev) => ({ ...prev, [goalId]: '' }));
  };

  const handleAddLinkedTask = async (goalId: number, workspaceId: number) => {
    const text = (taskInputs[goalId] ?? '').trim();
    if (!text) return;
    await addTask({
      title: text,
      dayChoice: 'today',
      timeHHMM: '10:00',
      priority: 1,
      alarmOn: false,
      workspaceId,
      goalId,
      module: 'goals',
    });
    setTaskInputs((prev) => ({ ...prev, [goalId]: '' }));
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <View style={styles.flexOne}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Long-term focus</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Goals</Text>
        </View>
        <Pressable
          onPress={() => {
            void triggerLightHaptic();
            setCreateOpen(true);
          }}
          style={[styles.addBtn, { backgroundColor: colors.accent }]}
        >
          <Plus size={18} color={colors.onAccent} />
          <Text style={[styles.btnText, { color: colors.onAccent }]}>Naya Goal</Text>
        </Pressable>
      </View>

      <WorkspaceSwitcher />

      {scopedGoals.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Target size={28} color={colors.accent} />
          <Text style={[styles.cardTitle, { color: colors.ink }]}>Apna pehla Goal set karo</Text>
          <Text style={[styles.body, { color: colors.mute }]}>
            Target number (e.g. 12 books, 100%, ₹50000), chhote milestones aur daily tasks link
            karo.
          </Text>
        </View>
      ) : (
        <View style={styles.stack}>
          {scopedGoals.map((goal) => {
            const gMilestones = milestones.filter((m) => m.goalId === goal.id);
            const linkedTasks = tasks.filter((t) => t.goalId === goal.id);
            const doneTasks = linkedTasks.filter((t) => t.doneAt !== null).length;
            const summary = computeGoalProgress(goal, gMilestones, linkedTasks.length, doneTasks);

            return (
              <View
                key={goal.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={[styles.cardTitle, { color: colors.ink }]}>{goal.title}</Text>
                    {goal.description ? (
                      <Text style={[styles.caption, { color: colors.mute }]}>
                        {goal.description}
                      </Text>
                    ) : null}
                  </View>
                  <Pressable
                    onPress={() => handleCycleStatus(goal.id, goal.status)}
                    style={[
                      styles.statusBadge,
                      { borderColor: colors.line, backgroundColor: colors.bg },
                    ]}
                  >
                    <Text style={[styles.captionStrong, { color: colors.accent }]}>
                      {goal.status.toUpperCase()}
                    </Text>
                  </Pressable>
                </View>

                <View style={[styles.barTrack, { backgroundColor: colors.line }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${summary.overallPercent}%`,
                        backgroundColor: goal.status === 'done' ? colors.ok : colors.accent,
                      },
                    ]}
                  />
                </View>

                <View style={styles.rowBetween}>
                  <Text style={[styles.caption, { color: colors.mute }]}>
                    {goal.currentValue}/{goal.targetValue} {goal.unit} · {summary.overallPercent}%
                    {goal.deadline ? ` · Due ${goal.deadline}` : ''}
                  </Text>
                  <View style={styles.rowGap}>
                    <Pressable
                      onPress={() => void setGoalValue(goal.id, Math.max(0, goal.currentValue - 1))}
                      style={[styles.stepBtn, { borderColor: colors.line }]}
                    >
                      <Text style={[styles.bodyStrong, { color: colors.ink }]}>-</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => void setGoalValue(goal.id, goal.currentValue + 1)}
                      style={[styles.stepBtn, { borderColor: colors.line }]}
                    >
                      <Text style={[styles.bodyStrong, { color: colors.ink }]}>+</Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        Alert.alert('Delete Goal', `"${goal.title}" delete karein?`, [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Delete',
                            style: 'destructive',
                            onPress: () => void deleteGoal(goal.id),
                          },
                        ])
                      }
                      style={[styles.stepBtn, { borderColor: colors.line }]}
                    >
                      <Trash2 size={14} color={colors.bad} />
                    </Pressable>
                  </View>
                </View>

                {/* Milestones Section */}
                <Text style={[styles.captionStrong, { color: colors.mute }]}>
                  Milestones ({summary.doneMilestones}/{summary.totalMilestones}) · Linked Tasks (
                  {summary.linkedTasksDone}/{summary.linkedTasksTotal})
                </Text>

                {gMilestones.map((m) => (
                  <View key={m.id} style={styles.milestoneRow}>
                    <Pressable
                      onPress={() => void toggleMilestone(m.id)}
                      style={[styles.rowGap, styles.flexOne]}
                    >
                      {m.done ? (
                        <CheckCircle2 size={18} color={colors.ok} />
                      ) : (
                        <Circle size={18} color={colors.mute} />
                      )}
                      <Text
                        style={[
                          styles.body,
                          {
                            color: m.done ? colors.mute : colors.ink,
                            textDecorationLine: m.done ? 'line-through' : 'none',
                          },
                        ]}
                      >
                        {m.title}
                      </Text>
                    </Pressable>
                    <Pressable onPress={() => void deleteMilestone(m.id)} hitSlop={8}>
                      <Trash2 size={14} color={colors.mute} />
                    </Pressable>
                  </View>
                ))}

                <View style={styles.inlineRow}>
                  <TextInput
                    value={milestoneInputs[goal.id] ?? ''}
                    onChangeText={(txt) =>
                      setMilestoneInputs((prev) => ({ ...prev, [goal.id]: txt }))
                    }
                    placeholder="Add milestone..."
                    placeholderTextColor={colors.mute}
                    style={[styles.inlineInput, { color: colors.ink, borderColor: colors.line }]}
                  />
                  <Pressable
                    onPress={() => void handleAddMilestone(goal.id)}
                    style={[styles.inlineBtn, { backgroundColor: colors.accentTint }]}
                  >
                    <Text style={[styles.captionStrong, { color: colors.accent }]}>+ Step</Text>
                  </Pressable>
                </View>

                <View style={styles.inlineRow}>
                  <TextInput
                    value={taskInputs[goal.id] ?? ''}
                    onChangeText={(txt) => setTaskInputs((prev) => ({ ...prev, [goal.id]: txt }))}
                    placeholder="Link Aaj task to goal..."
                    placeholderTextColor={colors.mute}
                    style={[styles.inlineInput, { color: colors.ink, borderColor: colors.line }]}
                  />
                  <Pressable
                    onPress={() => void handleAddLinkedTask(goal.id, goal.workspaceId)}
                    style={[styles.inlineBtn, { backgroundColor: colors.accentTint }]}
                  >
                    <Text style={[styles.captionStrong, { color: colors.accent }]}>+ Task</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Create Goal Modal */}
      <Modal visible={createOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Text style={[styles.cardTitle, { color: colors.ink }]}>Naya Goal</Text>
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.stackSm}>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Goal title (e.g. DSA 150 questions, Emergency Fund)"
                placeholderTextColor={colors.mute}
                style={[styles.inlineInput, { color: colors.ink, borderColor: colors.line }]}
              />
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Why / Details (optional)"
                placeholderTextColor={colors.mute}
                style={[styles.inlineInput, { color: colors.ink, borderColor: colors.line }]}
              />
              <View style={styles.inlineRow}>
                <TextInput
                  value={targetStr}
                  onChangeText={setTargetStr}
                  keyboardType="numeric"
                  placeholder="Target (e.g. 100)"
                  placeholderTextColor={colors.mute}
                  style={[styles.inlineInput, { color: colors.ink, borderColor: colors.line }]}
                />
                <TextInput
                  value={unit}
                  onChangeText={setUnit}
                  placeholder="Unit (%, books, km)"
                  placeholderTextColor={colors.mute}
                  style={[styles.inlineInput, { color: colors.ink, borderColor: colors.line }]}
                />
              </View>
              <TextInput
                value={deadline}
                onChangeText={setDeadline}
                placeholder="Deadline YYYY-MM-DD (optional)"
                placeholderTextColor={colors.mute}
                style={[styles.inlineInput, { color: colors.ink, borderColor: colors.line }]}
              />
            </ScrollView>
            <View style={styles.rowBetween}>
              <Pressable onPress={() => setCreateOpen(false)} style={styles.backBtn}>
                <Text style={[styles.bodyStrong, { color: colors.mute }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleCreateGoal()}
                style={[styles.addBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.btnText, { color: colors.onAccent }]}>Save Goal</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  backBtn: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexOne: { flex: 1 },
  eyebrow: { ...typography.caption },
  title: { ...typography.largeTitle },
  addBtn: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  btnText: { ...typography.bodyStrong },
  stack: { gap: spacing.md, marginBottom: spacing.xl },
  stackSm: { gap: spacing.sm },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardTitle: { ...typography.title2 },
  body: { ...typography.body },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  statusBadge: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  barTrack: { height: 8, borderRadius: 99, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 99 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: 2,
  },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  inlineInput: {
    flex: 1,
    minHeight: 40,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  inlineBtn: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
    maxHeight: '80%',
  },
  modalScroll: { maxHeight: 340 },
});
