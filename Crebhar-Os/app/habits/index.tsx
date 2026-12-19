import { useRouter } from 'expo-router';
import { BarChart3, CheckCircle2, Circle, Flame, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { AppHeader, ConfirmSheet, EmptyState, FormSheet, InlineBanner } from '@/components/ui';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { useI18n } from '@/core/i18n';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { addDaysToDate, formatLocalDateKey } from '@/core/utils/date';
import { triggerLightHaptic } from '@/core/utils/haptics';
import {
  computeHabitStreak,
  useHabitsStore,
  type Habit,
  type HabitFrequency,
} from '@/features/habits';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

const FREQ_OPTIONS: { key: HabitFrequency; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekdays', label: 'Mon–Fri' },
  { key: 'weekly', label: 'Weekly' },
];

export default function HabitsScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const habits = useHabitsStore((s) => s.habits);
  const logs = useHabitsStore((s) => s.logs);
  const addHabit = useHabitsStore((s) => s.addHabit);
  const updateHabit = useHabitsStore((s) => s.updateHabit);
  const toggleHabitForDate = useHabitsStore((s) => s.toggleHabitForDate);
  const deleteHabit = useHabitsStore((s) => s.deleteHabit);

  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [formError, setFormError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const todayDate = useMemo(() => new Date(), []);
  const todayKey = formatLocalDateKey(todayDate);

  const last5Days = useMemo(() => {
    const res: { key: string; short: string }[] = [];
    for (let offset = -4; offset <= 0; offset += 1) {
      const d = addDaysToDate(todayDate, offset);
      res.push({
        key: formatLocalDateKey(d),
        short:
          offset === 0
            ? t('today_title')
            : d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2),
      });
    }
    return res;
  }, [t, todayDate]);

  const expandedIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const activeWriteWsId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => !w.archived)?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  const scopedHabits = useMemo(() => {
    if (!expandedIds) return habits.filter((h) => !h.archived);
    const allowed = new Set(expandedIds);
    return habits.filter((h) => !h.archived && allowed.has(h.workspaceId));
  }, [expandedIds, habits]);

  const openCreate = () => {
    setEditingHabitId(null);
    setTitle('');
    setFrequency('daily');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (habit: Habit) => {
    setEditingHabitId(habit.id);
    setTitle(habit.title);
    setFrequency(habit.frequency);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      setFormError(null);
      if (editingHabitId !== null) {
        await updateHabit(editingHabitId, { title, frequency });
        setBanner({ tone: 'success', text: 'Habit updated.' });
      } else {
        await addHabit({
          workspaceId: activeWriteWsId,
          title,
          frequency,
        });
        setBanner({ tone: 'success', text: 'Habit created.' });
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save habit.');
    }
  };

  return (
    <ScreenContainer>
      <AppHeader
        subtitle="Consistency & Streaks"
        title={t('mod_habits_title')}
        backLabel={t('common_back')}
        rightSlot={
          <>
            <Pressable
              onPress={() => router.push('/stats')}
              style={[styles.iconPill, { borderColor: colors.line, backgroundColor: colors.card }]}
            >
              <BarChart3 size={15} color={colors.accent} />
              <Text style={[styles.captionStrong, { color: colors.ink }]}>Stats</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                void triggerLightHaptic();
                openCreate();
              }}
              style={[styles.addBtn, { backgroundColor: colors.accent }]}
            >
              <Plus size={18} color={colors.onAccent} />
            </Pressable>
          </>
        }
      />

      <InlineBanner
        tone={banner?.tone}
        message={banner?.text ?? null}
        onDismiss={() => setBanner(null)}
      />

      <WorkspaceSwitcher />

      {scopedHabits.length === 0 ? (
        <EmptyState
          icon={<Flame size={26} color={colors.sun} />}
          title="Build daily momentum"
          description="Track hydration, workouts, reading, or journaling and keep your streaks alive."
          ctaLabel="New Habit"
          onCtaPress={openCreate}
        />
      ) : (
        <View style={styles.stack}>
          {scopedHabits.map((habit) => {
            const streak = computeHabitStreak(habit, logs, todayDate);
            return (
              <View
                key={habit.id}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={[styles.cardTitle, { color: colors.ink }]}>{habit.title}</Text>
                    <Text style={[styles.caption, { color: colors.mute }]}>
                      {habit.frequency} · Best {streak.bestStreak}d · Total{' '}
                      {streak.totalCompletions}
                    </Text>
                  </View>
                  <View style={[styles.streakPill, { backgroundColor: colors.accentTint }]}>
                    <Flame size={14} color={colors.sun} />
                    <Text style={[styles.captionStrong, { color: colors.accent }]}>
                      {streak.currentStreak}d
                    </Text>
                  </View>
                  <Pressable onPress={() => openEdit(habit)} hitSlop={8}>
                    <Pencil size={15} color={colors.mute} />
                  </Pressable>
                  <Pressable onPress={() => setPendingDeleteId(habit.id)} hitSlop={8}>
                    <Trash2 size={15} color={colors.bad} />
                  </Pressable>
                </View>

                <View style={styles.daysGrid}>
                  {last5Days.map((day) => {
                    const isDone = logs.some(
                      (l) => l.habitId === habit.id && l.date === day.key && l.done
                    );
                    const isToday = day.key === todayKey;
                    return (
                      <Pressable
                        key={day.key}
                        onPress={() => {
                          void triggerLightHaptic();
                          void toggleHabitForDate(habit.id, day.key);
                        }}
                        style={[
                          styles.dayBtn,
                          {
                            borderColor: isToday ? colors.accent : colors.line,
                            backgroundColor: isDone ? colors.accentTint : colors.bg,
                          },
                        ]}
                      >
                        <Text style={[styles.caption, { color: colors.mute }]} numberOfLines={1}>
                          {day.short}
                        </Text>
                        {isDone ? (
                          <CheckCircle2 size={18} color={colors.ok} />
                        ) : (
                          <Circle size={18} color={colors.mute} />
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      )}

      <FormSheet
        visible={modalOpen}
        title={editingHabitId !== null ? 'Edit Habit' : 'New Habit'}
        onClose={() => setModalOpen(false)}
        errorText={formError}
        onPrimaryPress={() => void handleSave()}
      >
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Habit name (e.g. 30 min Reading)"
          placeholderTextColor={colors.mute}
          style={[
            styles.input,
            { color: colors.ink, borderColor: colors.line, backgroundColor: colors.bg },
          ]}
        />
        <View style={styles.rowGapWrap}>
          {FREQ_OPTIONS.map((f) => (
            <Pressable
              key={f.key}
              onPress={() => setFrequency(f.key)}
              style={[
                styles.freqChip,
                {
                  backgroundColor: frequency === f.key ? colors.accent : colors.bg,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text
                style={[
                  styles.captionStrong,
                  { color: frequency === f.key ? colors.onAccent : colors.ink },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </FormSheet>

      <ConfirmSheet
        visible={pendingDeleteId !== null}
        title={t('common_delete_title')}
        message="This habit and its streak history will be permanently removed."
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId !== null) void deleteHabit(pendingDeleteId);
          setPendingDeleteId(null);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  iconPill: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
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
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGapWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  daysGrid: { flexDirection: 'row', gap: spacing.xs, marginTop: 4 },
  dayBtn: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingVertical: spacing.xs + 2,
    alignItems: 'center',
    gap: 4,
  },
  input: {
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  freqChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
});
