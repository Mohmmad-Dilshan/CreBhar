import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Circle,
  Flame,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { addDaysToDate, formatLocalDateKey } from '@/core/utils/date';
import { triggerLightHaptic } from '@/core/utils/haptics';
import { computeHabitStreak, useHabitsStore, type HabitFrequency } from '@/features/habits';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

const FREQ_OPTIONS: { key: HabitFrequency; label: string }[] = [
  { key: 'daily', label: 'Roz (Daily)' },
  { key: 'weekdays', label: 'Mon–Fri' },
  { key: 'weekly', label: 'Weekly' },
];

export default function HabitsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const habits = useHabitsStore((s) => s.habits);
  const logs = useHabitsStore((s) => s.logs);
  const addHabit = useHabitsStore((s) => s.addHabit);
  const toggleHabitForDate = useHabitsStore((s) => s.toggleHabitForDate);
  const deleteHabit = useHabitsStore((s) => s.deleteHabit);

  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');

  const todayDate = useMemo(() => new Date(), []);
  const todayKey = formatLocalDateKey(todayDate);

  const last5Days = useMemo(() => {
    const res: { key: string; short: string }[] = [];
    for (let offset = -4; offset <= 0; offset += 1) {
      const d = addDaysToDate(todayDate, offset);
      res.push({
        key: formatLocalDateKey(d),
        short:
          offset === 0 ? 'Aaj' : d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2),
      });
    }
    return res;
  }, [todayDate]);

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

  const handleSave = async () => {
    try {
      await addHabit({
        workspaceId: activeWriteWsId,
        title,
        frequency,
      });
      setTitle('');
      setFrequency('daily');
      setModalOpen(false);
    } catch (err) {
      Alert.alert('Habit', err instanceof Error ? err.message : 'Save nahi ho paya');
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <View style={styles.flexOne}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Consistency &amp; Streaks</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Habits</Text>
        </View>
        <Pressable
          onPress={() => router.push('/stats')}
          style={[styles.iconPill, { borderColor: colors.line, backgroundColor: colors.card }]}
        >
          <BarChart3 size={16} color={colors.accent} />
          <Text style={[styles.captionStrong, { color: colors.ink }]}>Stats</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            void triggerLightHaptic();
            setModalOpen(true);
          }}
          style={[styles.addBtn, { backgroundColor: colors.accent }]}
        >
          <Plus size={18} color={colors.onAccent} />
        </Pressable>
      </View>

      <WorkspaceSwitcher />

      {scopedHabits.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Flame size={28} color={colors.sun} />
          <Text style={[styles.cardTitle, { color: colors.ink }]}>Roz ki chhoti Habits</Text>
          <Text style={[styles.body, { color: colors.mute }]}>
            Paani, Workout, Reading, Journal add karo aur roz streak build karo! Stats button se
            weekly chart aur Raat Review alarm bhi milega.
          </Text>
        </View>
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
                  <Pressable onPress={() => void deleteHabit(habit.id)} hitSlop={8}>
                    <Trash2 size={16} color={colors.bad} />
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
                        <Text style={[styles.caption, { color: colors.mute }]}>{day.short}</Text>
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

      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={[styles.backdrop, { backgroundColor: colors.veil }]}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Text style={[styles.cardTitle, { color: colors.ink }]}>Nayi Habit</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Habit name (e.g. 30 min Reading, No Junk)"
              placeholderTextColor={colors.mute}
              style={[styles.input, { color: colors.ink, borderColor: colors.line }]}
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
            <View style={styles.rowBetween}>
              <Pressable onPress={() => setModalOpen(false)} style={styles.backBtn}>
                <Text style={[styles.bodyStrong, { color: colors.mute }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleSave()}
                style={[styles.saveBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.bodyStrong, { color: colors.onAccent }]}>Save Habit</Text>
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
  iconPill: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    minHeight: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stack: { gap: spacing.md, marginBottom: spacing.xl },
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
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingVertical: spacing.xs,
    alignItems: 'center',
    gap: 4,
  },
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  modalCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  input: {
    minHeight: 42,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  freqChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
});
