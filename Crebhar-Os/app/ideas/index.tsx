import { CheckSquare, Lightbulb, Pencil, Plus, Target, Trash2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { AppHeader, ConfirmSheet, EmptyState, FormSheet, InlineBanner } from '@/components/ui';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { useI18n } from '@/core/i18n';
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
  const { t } = useI18n();
  const ideas = useIdeasStore((s) => s.ideas);
  const addIdea = useIdeasStore((s) => s.addIdea);
  const updateIdea = useIdeasStore((s) => s.updateIdea);
  const setVerdictOverride = useIdeasStore((s) => s.setVerdictOverride);
  const setIdeaStatus = useIdeasStore((s) => s.setIdeaStatus);
  const deleteIdea = useIdeasStore((s) => s.deleteIdea);

  const addGoal = useGoalsStore((s) => s.addGoal);
  const addTask = useTasksStore((s) => s.addTask);
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const [filter, setFilter] = useState<FilterVerdict>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIdeaId, setEditingIdeaId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [problem, setProblem] = useState('');
  const [audience, setAudience] = useState('');
  const [impact, setImpact] = useState(4);
  const [effort, setEffort] = useState(2);
  const [cost, setCost] = useState(1);
  const [speed, setSpeed] = useState(4);
  const [fit, setFit] = useState(4);
  const [formError, setFormError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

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

  const openCreate = () => {
    setEditingIdeaId(null);
    setTitle('');
    setProblem('');
    setAudience('');
    setImpact(4);
    setEffort(2);
    setCost(1);
    setSpeed(4);
    setFit(4);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (idea: Idea) => {
    setEditingIdeaId(idea.id);
    setTitle(idea.title);
    setProblem(idea.problem ?? '');
    setAudience(idea.audience ?? '');
    setImpact(idea.impact);
    setEffort(idea.effort);
    setCost(idea.cost);
    setSpeed(idea.speed);
    setFit(idea.fit);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      setFormError(null);
      if (editingIdeaId !== null) {
        await updateIdea(editingIdeaId, {
          title,
          problem,
          audience,
          impact,
          effort,
          cost,
          speed,
          fit,
        });
        setBanner({ tone: 'success', text: 'Idea updated and re-scored.' });
      } else {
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
        setBanner({ tone: 'success', text: 'Idea saved.' });
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save idea.');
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
    setBanner({ tone: 'success', text: `"${idea.title}" added to Goals.` });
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
    setBanner({ tone: 'success', text: `"${idea.title}" added to Today.` });
  };

  const verdictColor = (v: IdeaVerdict): string => {
    if (v === 'build_now') return colors.ok;
    if (v === 'later') return colors.sun;
    return colors.mute;
  };

  return (
    <ScreenContainer>
      <AppHeader
        subtitle="Scoring Matrix"
        title={t('mod_ideas_title')}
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

      <View style={styles.filterRow}>
        {(
          [
            { key: 'all', label: t('common_all') },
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
        <EmptyState
          icon={<Lightbulb size={26} color={colors.sun} />}
          title="No scored ideas yet"
          description="Score Impact, Effort, Cost, Speed, and Fit to get an instant Build Now, Later, or Park verdict."
          ctaLabel="Add Idea"
          onCtaPress={openCreate}
        />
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
                    onPress={() => openEdit(idea)}
                    style={[styles.actionBtn, { borderColor: colors.line }]}
                  >
                    <Pencil size={13} color={colors.accent} />
                    <Text style={[styles.captionStrong, { color: colors.ink }]}>
                      {t('common_edit')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handleConvertToGoal(idea)}
                    style={[styles.actionBtn, { borderColor: colors.line }]}
                  >
                    <Target size={13} color={colors.accent} />
                    <Text style={[styles.captionStrong, { color: colors.ink }]}>To Goal</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handleConvertToTask(idea)}
                    style={[styles.actionBtn, { borderColor: colors.line }]}
                  >
                    <CheckSquare size={13} color={colors.accent} />
                    <Text style={[styles.captionStrong, { color: colors.ink }]}>To Task</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setPendingDeleteId(idea.id)}
                    style={[styles.actionBtn, { borderColor: colors.line }]}
                  >
                    <Trash2 size={13} color={colors.bad} />
                    <Text style={[styles.captionStrong, { color: colors.bad }]}>
                      {t('common_delete')}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <FormSheet
        visible={modalOpen}
        title={
          editingIdeaId !== null
            ? `Edit Idea · ${liveScore.score}/100`
            : `New Idea · ${liveScore.score}/100`
        }
        onClose={() => setModalOpen(false)}
        errorText={formError}
        onPrimaryPress={() => void handleSave()}
      >
        <Text style={[styles.captionStrong, { color: verdictColor(liveScore.verdict) }]}>
          Verdict: {formatVerdictLabel(liveScore.verdict)}
        </Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Idea title"
          placeholderTextColor={colors.mute}
          style={[
            styles.input,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <TextInput
          value={problem}
          onChangeText={setProblem}
          placeholder="Problem solved (optional)"
          placeholderTextColor={colors.mute}
          style={[
            styles.input,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <TextInput
          value={audience}
          onChangeText={setAudience}
          placeholder="Target audience (optional)"
          placeholderTextColor={colors.mute}
          style={[
            styles.input,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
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
      </FormSheet>

      <ConfirmSheet
        visible={pendingDeleteId !== null}
        title={t('common_delete_title')}
        message={t('common_delete_body')}
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId !== null) void deleteIdea(pendingDeleteId);
          setPendingDeleteId(null);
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
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  chipPill: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  stack: { gap: spacing.sm, marginBottom: spacing.xl },
  card: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardTitle: { ...typography.title2 },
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
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  input: {
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  metricRow: { gap: 4 },
  scoreBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
