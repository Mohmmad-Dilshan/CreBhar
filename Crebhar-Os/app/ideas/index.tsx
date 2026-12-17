import { useRouter } from 'expo-router';
import { ArrowLeft, CheckSquare, Lightbulb, Plus, Target, Trash2 } from 'lucide-react-native';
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
import { useGoalsStore } from '@/features/goals';
import {
  computeIdeaScore,
  filterIdeasByWorkspaces,
  formatVerdictLabel,
  getEffectiveIdeaVerdict,
  useIdeasStore,
  type Idea,
  type IdeaVerdict,
} from '@/features/ideas';
import { useTasksStore } from '@/features/tasks';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

const SCORE_LEVELS = [1, 2, 3, 4, 5] as const;
type FilterVerdict = 'all' | IdeaVerdict;

export default function IdeasScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const ideas = useIdeasStore((s) => s.ideas);
  const addIdea = useIdeasStore((s) => s.addIdea);
  const setVerdictOverride = useIdeasStore((s) => s.setVerdictOverride);
  const setIdeaStatus = useIdeasStore((s) => s.setIdeaStatus);
  const deleteIdea = useIdeasStore((s) => s.deleteIdea);

  const addGoal = useGoalsStore((s) => s.addGoal);
  const addTask = useTasksStore((s) => s.addTask);
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const [filter, setFilter] = useState<FilterVerdict>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [problem, setProblem] = useState('');
  const [audience, setAudience] = useState('');
  const [impact, setImpact] = useState(4);
  const [effort, setEffort] = useState(2);
  const [cost, setCost] = useState(1);
  const [speed, setSpeed] = useState(4);
  const [fit, setFit] = useState(4);

  const expandedIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const activeWriteWsId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => !w.archived)?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  const liveScore = useMemo(
    () => computeIdeaScore({ impact, effort, cost, speed, fit }),
    [cost, effort, fit, impact, speed]
  );

  const scopedIdeas = useMemo(() => {
    const wsFiltered = filterIdeasByWorkspaces(ideas, expandedIds);
    if (filter === 'all') return wsFiltered;
    return wsFiltered.filter((i) => getEffectiveIdeaVerdict(i) === filter);
  }, [expandedIds, filter, ideas]);

  const handleSave = async () => {
    try {
      await addIdea({
        workspaceId: activeWriteWsId,
        title,
        problem,
        audience,
        impact,
        effort,
        cost,
        speed,
        fit,
      });
      setTitle('');
      setProblem('');
      setAudience('');
      setModalOpen(false);
    } catch (err) {
      Alert.alert('Idea Bank', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  const handleConvertToGoal = async (idea: Idea) => {
    await addGoal({
      workspaceId: idea.workspaceId,
      title: idea.title,
      description: idea.problem ?? 'Converted from Idea Bank',
      unit: '%',
      targetValue: 100,
    });
    await setIdeaStatus(idea.id, 'building');
    Alert.alert('Converted', `"${idea.title}" Goals me add ho gaya!`);
  };

  const handleConvertToTask = async (idea: Idea) => {
    await addTask({
      title: `Validate idea: ${idea.title}`,
      notes: idea.problem,
      dayChoice: 'today',
      timeHHMM: '10:00',
      priority: 1,
      alarmOn: false,
      workspaceId: idea.workspaceId,
      module: 'ideas',
    });
    Alert.alert('Converted', `"${idea.title}" Aaj ke task me add ho gaya!`);
  };

  const verdictColor = (v: IdeaVerdict): string => {
    if (v === 'build_now') return colors.ok;
    if (v === 'later') return colors.sun;
    return colors.mute;
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <View style={styles.flexOne}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Startup & Content Filter</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Idea Bank</Text>
        </View>
        <Pressable
          onPress={() => {
            void triggerLightHaptic();
            setModalOpen(true);
          }}
          style={[styles.addBtn, { backgroundColor: colors.accent }]}
        >
          <Plus size={18} color={colors.onAccent} />
          <Text style={[styles.btnText, { color: colors.onAccent }]}>Add</Text>
        </Pressable>
      </View>

      <WorkspaceSwitcher />

      <View style={styles.filterRow}>
        {(
          [
            { key: 'all', label: 'All' },
            { key: 'build_now', label: 'Build now' },
            { key: 'later', label: 'Later' },
            { key: 'park', label: 'Park' },
          ] as const
        ).map((tab) => {
          const active = filter === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              style={[
                styles.chipPill,
                {
                  backgroundColor: active ? colors.accent : colors.card,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text
                style={[styles.captionStrong, { color: active ? colors.onAccent : colors.ink }]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {scopedIdeas.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Lightbulb size={28} color={colors.accent} />
          <Text style={[styles.cardTitle, { color: colors.ink }]}>Koi Idea scored nahi</Text>
          <Text style={[styles.body, { color: colors.mute }]}>
            Impact, Effort, Cost, Speed aur Fit score karo — instant Build Now / Later / Park
            verdict milega.
          </Text>
        </View>
      ) : (
        <View style={styles.stack}>
          {scopedIdeas.map((idea) => {
            const effVerdict = getEffectiveIdeaVerdict(idea);
            return (
              <View
                key={idea.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={[styles.cardTitle, { color: colors.ink }]}>{idea.title}</Text>
                    {idea.problem ? (
                      <Text style={[styles.caption, { color: colors.mute }]}>{idea.problem}</Text>
                    ) : null}
                  </View>
                  <View style={[styles.scoreBadge, { backgroundColor: colors.accentTint }]}>
                    <Text style={[styles.scoreNum, { color: colors.accent }]}>{idea.score}</Text>
                  </View>
                </View>

                <View style={styles.rowBetween}>
                  <Text style={[styles.caption, { color: colors.mute }]}>
                    I:{idea.impact} E:{idea.effort} C:{idea.cost} S:{idea.speed} F:{idea.fit}
                  </Text>
                  <Pressable
                    onPress={() => {
                      const order: IdeaVerdict[] = ['build_now', 'later', 'park'];
                      const next = order[(order.indexOf(effVerdict) + 1) % order.length]!;
                      void setVerdictOverride(idea.id, next);
                    }}
                    style={[styles.verdictChip, { borderColor: verdictColor(effVerdict) }]}
                  >
                    <Text style={[styles.captionStrong, { color: verdictColor(effVerdict) }]}>
                      {formatVerdictLabel(effVerdict)}
                      {idea.verdictOverride ? ' *' : ''}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.rowGapWrap}>
                  <Pressable
                    onPress={() => void handleConvertToGoal(idea)}
                    style={[styles.actionBtn, { borderColor: colors.line }]}
                  >
                    <Target size={14} color={colors.accent} />
                    <Text style={[styles.captionStrong, { color: colors.ink }]}>To Goal</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handleConvertToTask(idea)}
                    style={[styles.actionBtn, { borderColor: colors.line }]}
                  >
                    <CheckSquare size={14} color={colors.accent} />
                    <Text style={[styles.captionStrong, { color: colors.ink }]}>To Task</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void deleteIdea(idea.id)}
                    style={[styles.actionBtn, { borderColor: colors.line }]}
                  >
                    <Trash2 size={14} color={colors.bad} />
                    <Text style={[styles.captionStrong, { color: colors.bad }]}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Add Idea Modal */}
      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.cardTitle, { color: colors.ink }]}>Score New Idea</Text>
              <Text style={[styles.bodyStrong, { color: verdictColor(liveScore.verdict) }]}>
                {liveScore.score}/100 · {formatVerdictLabel(liveScore.verdict)}
              </Text>
            </View>
            <ScrollView style={styles.modalScroll} contentContainerStyle={styles.stackSm}>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Idea title"
                placeholderTextColor={colors.mute}
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
              />
              <TextInput
                value={problem}
                onChangeText={setProblem}
                placeholder="Problem solved (optional)"
                placeholderTextColor={colors.mute}
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
              />
              <TextInput
                value={audience}
                onChangeText={setAudience}
                placeholder="Target audience (optional)"
                placeholderTextColor={colors.mute}
                style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
              />

              {(
                [
                  { label: 'Impact (high = better)', val: impact, set: setImpact },
                  { label: 'Fit (skills/market)', val: fit, set: setFit },
                  { label: 'Speed to launch', val: speed, set: setSpeed },
                  { label: 'Effort required (1=low, 5=huge)', val: effort, set: setEffort },
                  { label: 'Cost required (1=free, 5=high)', val: cost, set: setCost },
                ] as const
              ).map((metric) => (
                <View key={metric.label} style={styles.metricRow}>
                  <Text style={[styles.caption, { color: colors.mute }]}>{metric.label}</Text>
                  <View style={styles.rowGapWrap}>
                    {SCORE_LEVELS.map((n) => (
                      <Pressable
                        key={n}
                        onPress={() => metric.set(n)}
                        style={[
                          styles.scoreBtn,
                          {
                            backgroundColor: metric.val === n ? colors.accent : colors.bg,
                            borderColor: colors.line,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.captionStrong,
                            { color: metric.val === n ? colors.onAccent : colors.ink },
                          ]}
                        >
                          {n}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))}
            </ScrollView>
            <View style={styles.rowBetween}>
              <Pressable onPress={() => setModalOpen(false)} style={styles.backBtn}>
                <Text style={[styles.bodyStrong, { color: colors.mute }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleSave()}
                style={[styles.addBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.btnText, { color: colors.onAccent }]}>Save Idea</Text>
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
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  chipPill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGapWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  scoreBadge: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNum: { ...typography.title2 },
  verdictChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
  },
  actionBtn: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
    maxHeight: '85%',
  },
  modalScroll: { maxHeight: 400 },
  input: {
    minHeight: 42,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  metricRow: { gap: 4 },
  scoreBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
