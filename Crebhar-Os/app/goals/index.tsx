import { CheckCircle2, Circle, Pencil, Plus, Target, Trash2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { AppHeader, ConfirmSheet, EmptyState, FormSheet, InlineBanner } from '@/components/ui';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { useI18n } from '@/core/i18n';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';
import {
  computeGoalProgress,
  filterGoalsByWorkspaces,
  useGoalsStore,
  type Goal,
  type GoalStatus,
} from '@/features/goals';
import { useTasksStore } from '@/features/tasks';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

export default function GoalsScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const goals = useGoalsStore((s) => s.goals);
  const milestones = useGoalsStore((s) => s.milestones);
  const addGoal = useGoalsStore((s) => s.addGoal);
  const updateGoal = useGoalsStore((s) => s.updateGoal);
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

  const [formOpen, setFormOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState('%');
  const [targetStr, setTargetStr] = useState('100');
  const [deadline, setDeadline] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [milestoneInputs, setMilestoneInputs] = useState<Record<number, string>>({});
  const [taskInputs, setTaskInputs] = useState<Record<number, string>>({});
  const [pendingDeleteGoalId, setPendingDeleteGoalId] = useState<number | null>(null);
  const [pendingDeleteMilestoneId, setPendingDeleteMilestoneId] = useState<number | null>(null);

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

  const openCreate = () => {
    setEditingGoalId(null);
    setTitle('');
    setDescription('');
    setUnit('%');
    setTargetStr('100');
    setDeadline('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (goal: Goal) => {
    setEditingGoalId(goal.id);
    setTitle(goal.title);
    setDescription(goal.description ?? '');
    setUnit(goal.unit);
    setTargetStr(String(goal.targetValue));
    setDeadline(goal.deadline ?? '');
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveGoal = async () => {
    try {
      setFormError(null);
      const targetValue = Number(targetStr);
      const safeTarget =
        Number.isFinite(targetValue) && targetValue > 0 ? Math.round(targetValue) : 100;
      if (editingGoalId !== null) {
        await updateGoal(editingGoalId, {
          title,
          description,
          unit: unit.trim() || '%',
          targetValue: safeTarget,
          deadline: deadline.trim() ? deadline.trim() : null,
        });
        setBanner({ tone: 'success', text: 'Goal updated.' });
      } else {
        await addGoal({
          workspaceId: activeWriteWsId,
          title,
          description,
          unit: unit.trim() || '%',
          targetValue: safeTarget,
          deadline: deadline.trim() ? deadline.trim() : null,
        });
        setBanner({ tone: 'success', text: 'Goal created.' });
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save goal.');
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
    try {
      await addMilestone({ goalId, title: text });
      setMilestoneInputs((prev) => ({ ...prev, [goalId]: '' }));
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not add milestone.',
      });
    }
  };

  const handleAddLinkedTask = async (goalId: number, workspaceId: number) => {
    const text = (taskInputs[goalId] ?? '').trim();
    if (!text) return;
    const created = await addTask({
      title: text,
      dayChoice: 'today',
      timeHHMM: '10:00',
      priority: 1,
      alarmOn: false,
      workspaceId,
      goalId,
      module: 'goals',
    });
    if (created) {
      setTaskInputs((prev) => ({ ...prev, [goalId]: '' }));
      setBanner({ tone: 'success', text: 'Task linked and added to Today.' });
    } else {
      setBanner({
        tone: 'error',
        text: useTasksStore.getState().error ?? 'Could not link task.',
      });
    }
  };

  return (
    <ScreenContainer>
      <AppHeader
        subtitle="Long-term focus"
        title={t('mod_goals_title')}
        backLabel={t('common_back')}
        rightSlot={
          <Pressable
            onPress={() => {
              void triggerLightHaptic();
              openCreate();
            }}
            style={[styles.addBtn, { backgroundColor: colors.accent }]}
          >
            <Plus size={18} color={colors.onAccent} />
          </Pressable>
        }
      />

      <InlineBanner
        tone={banner?.tone}
        message={banner?.text ?? null}
        onDismiss={() => setBanner(null)}
      />

      <WorkspaceSwitcher />

      {scopedGoals.length === 0 ? (
        <EmptyState
          icon={<Target size={26} color={colors.accent} />}
          title="Set your first goal"
          description="Track numeric targets (books, savings, hours) with milestones and linked daily tasks."
          ctaLabel="New Goal"
          onCtaPress={openCreate}
        />
      ) : (
        <View style={styles.stack}>
          {scopedGoals.map((goal) => {
            const gMilestones = milestones.filter((m) => m.goalId === goal.id);
            const linkedTasks = tasks.filter((item) => item.goalId === goal.id);
            const doneTasks = linkedTasks.filter((item) => item.doneAt !== null).length;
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
                      onPress={() => openEdit(goal)}
                      style={[styles.stepBtn, { borderColor: colors.line }]}
                    >
                      <Pencil size={13} color={colors.accent} />
                    </Pressable>
                    <Pressable
                      onPress={() => setPendingDeleteGoalId(goal.id)}
                      style={[styles.stepBtn, { borderColor: colors.line }]}
                    >
                      <Trash2 size={14} color={colors.bad} />
                    </Pressable>
                  </View>
                </View>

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
                    <Pressable onPress={() => setPendingDeleteMilestoneId(m.id)} hitSlop={8}>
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
                    returnKeyType="done"
                    onSubmitEditing={() => void handleAddMilestone(goal.id)}
                    style={[
                      styles.inlineInput,
                      { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
                    ]}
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
                    placeholder="Link Today task..."
                    placeholderTextColor={colors.mute}
                    returnKeyType="done"
                    onSubmitEditing={() => void handleAddLinkedTask(goal.id, goal.workspaceId)}
                    style={[
                      styles.inlineInput,
                      { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
                    ]}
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

      <FormSheet
        visible={formOpen}
        title={editingGoalId !== null ? 'Edit Goal' : 'New Goal'}
        onClose={() => setFormOpen(false)}
        errorText={formError}
        onPrimaryPress={() => void handleSaveGoal()}
      >
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Goal title"
          placeholderTextColor={colors.mute}
          style={[
            styles.inlineInput,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Description (optional)"
          placeholderTextColor={colors.mute}
          style={[
            styles.inlineInput,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <View style={styles.inlineRow}>
          <TextInput
            value={targetStr}
            onChangeText={setTargetStr}
            keyboardType="numeric"
            placeholder="Target (e.g. 100)"
            placeholderTextColor={colors.mute}
            style={[
              styles.inlineInput,
              { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
            ]}
          />
          <TextInput
            value={unit}
            onChangeText={setUnit}
            placeholder="Unit (%, books, km)"
            placeholderTextColor={colors.mute}
            style={[
              styles.inlineInput,
              { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
            ]}
          />
        </View>
        <TextInput
          value={deadline}
          onChangeText={setDeadline}
          placeholder="Deadline YYYY-MM-DD (optional)"
          placeholderTextColor={colors.mute}
          style={[
            styles.inlineInput,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
      </FormSheet>

      <ConfirmSheet
        visible={pendingDeleteGoalId !== null}
        title={t('common_delete_title')}
        message="This goal and its milestones will be permanently removed."
        onCancel={() => setPendingDeleteGoalId(null)}
        onConfirm={() => {
          if (pendingDeleteGoalId !== null) void deleteGoal(pendingDeleteGoalId);
          setPendingDeleteGoalId(null);
        }}
      />

      <ConfirmSheet
        visible={pendingDeleteMilestoneId !== null}
        title="Delete Milestone"
        message={t('common_delete_body')}
        onCancel={() => setPendingDeleteMilestoneId(null)}
        onConfirm={() => {
          if (pendingDeleteMilestoneId !== null) void deleteMilestone(pendingDeleteMilestoneId);
          setPendingDeleteMilestoneId(null);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stack: { gap: spacing.sm, marginBottom: spacing.xl },
  card: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardTitle: { ...typography.title2 },
  body: { ...typography.body },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  statusBadge: {
    borderWidth: StyleSheet.hairlineWidth,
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
    borderWidth: StyleSheet.hairlineWidth,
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
    minHeight: 42,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  inlineBtn: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
