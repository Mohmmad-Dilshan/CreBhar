import { useRouter } from 'expo-router';
import { ArrowLeft, Check, Play, Square, Timer } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { ThemeButton } from '@/components/ThemeButton';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { formatLocalDateKey } from '@/core/utils/date';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';
import {
  computeRemainingSeconds,
  formatFocusClock,
  summarizeFocusDay,
  useFocusStore,
  type FocusMode,
} from '@/features/focus';
import { useTasksStore } from '@/features/tasks';
import { useWorkspacesStore } from '@/features/workspaces';

const MODES: { mode: FocusMode; minutes: number; label: string }[] = [
  { mode: '25', minutes: 25, label: '25 min' },
  { mode: '50', minutes: 50, label: '50 min' },
  { mode: '5', minutes: 5, label: '5 min break' },
];

export default function FocusScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const activeTimer = useFocusStore((s) => s.activeTimer);
  const sessions = useFocusStore((s) => s.sessions);
  const startTimer = useFocusStore((s) => s.startTimer);
  const completeActiveTimer = useFocusStore((s) => s.completeActiveTimer);
  const cancelActiveTimer = useFocusStore((s) => s.cancelActiveTimer);

  const tasks = useTasksStore((s) => s.tasks);
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const [selectedPreset, setSelectedPreset] = useState<{ mode: FocusMode; minutes: number }>({
    mode: '25',
    minutes: 25,
  });
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [tickNowMs, setTickNowMs] = useState(() => Date.now());
  const autoCompletedEndsAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!activeTimer) return;
    const id = setInterval(() => {
      const now = Date.now();
      setTickNowMs(now);
      if (now >= activeTimer.endsAtMs && autoCompletedEndsAtRef.current !== activeTimer.endsAtMs) {
        autoCompletedEndsAtRef.current = activeTimer.endsAtMs;
        void completeActiveTimer();
      }
    }, 1000);

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        const now = Date.now();
        setTickNowMs(now);
        if (
          now >= activeTimer.endsAtMs &&
          autoCompletedEndsAtRef.current !== activeTimer.endsAtMs
        ) {
          autoCompletedEndsAtRef.current = activeTimer.endsAtMs;
          void completeActiveTimer();
        }
      }
    });

    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [activeTimer, completeActiveTimer]);

  const remainingSeconds = useMemo(() => {
    if (activeTimer) {
      return computeRemainingSeconds(activeTimer.endsAtMs, tickNowMs);
    }
    return selectedPreset.minutes * 60;
  }, [activeTimer, selectedPreset.minutes, tickNowMs]);

  const todayKey = formatLocalDateKey(new Date());
  const todayStats = useMemo(() => summarizeFocusDay(sessions, todayKey), [sessions, todayKey]);

  const pendingTasks = useMemo(() => tasks.filter((t) => t.doneAt === null).slice(0, 8), [tasks]);

  const activeWriteWsId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => !w.archived)?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <View style={styles.headerLeft}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Ek kaam, poora dhyaan</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Focus</Text>
          <Text style={[styles.caption, { color: colors.mute }]}>
            Aaj: {todayStats.completedCount} sessions · {todayStats.totalMinutes} min focused
          </Text>
        </View>
        <ThemeButton />
      </View>

      <View style={[styles.timerCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <View
          style={[styles.ringPreview, { borderColor: activeTimer ? colors.accent : colors.sun }]}
        >
          <Timer size={28} color={activeTimer ? colors.accent : colors.sun} />
          <Text style={[styles.clock, { color: colors.ink }]}>
            {formatFocusClock(remainingSeconds)}
          </Text>
          <Text style={[styles.status, { color: colors.mute }]}>
            {activeTimer ? `${activeTimer.plannedMinutes} min running` : 'Ready'}
          </Text>
        </View>

        <View style={styles.chipsRow}>
          {MODES.map((item) => {
            const isSelected = activeTimer
              ? activeTimer.mode === item.mode
              : selectedPreset.mode === item.mode;
            return (
              <Pressable
                key={item.mode}
                disabled={Boolean(activeTimer)}
                onPress={() => {
                  void triggerSelectionHaptic();
                  setSelectedPreset({ mode: item.mode, minutes: item.minutes });
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isSelected ? colors.accent : colors.bg,
                    borderColor: colors.line,
                  },
                ]}
              >
                <Text
                  style={[styles.chipText, { color: isSelected ? colors.onAccent : colors.ink }]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.actionsRow}>
          {!activeTimer ? (
            <Pressable
              onPress={() => {
                void triggerLightHaptic();
                setTickNowMs(Date.now());
                void startTimer({
                  mode: selectedPreset.mode,
                  minutes: selectedPreset.minutes,
                  workspaceId: activeWriteWsId,
                  taskId: selectedTaskId,
                });
              }}
              style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
            >
              <Play size={18} color={colors.onAccent} />
              <Text style={[styles.btnText, { color: colors.onAccent }]}>Start Focus</Text>
            </Pressable>
          ) : (
            <>
              <Pressable
                onPress={() => {
                  void triggerLightHaptic();
                  void completeActiveTimer();
                }}
                style={[styles.primaryBtn, { backgroundColor: colors.ok }]}
              >
                <Check size={18} color={colors.onAccent} />
                <Text style={[styles.btnText, { color: colors.onAccent }]}>Finish &amp; Log</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  void triggerSelectionHaptic();
                  void cancelActiveTimer();
                }}
                style={[styles.secondaryBtn, { borderColor: colors.bad }]}
              >
                <Square size={16} color={colors.bad} />
                <Text style={[styles.btnText, { color: colors.bad }]}>Stop</Text>
              </Pressable>
            </>
          )}
        </View>

        {/* Session Dots */}
        <View style={styles.dotsRow}>
          {Array.from({ length: Math.max(4, todayStats.completedCount) }).map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.sessionDot,
                {
                  backgroundColor: idx < todayStats.completedCount ? colors.ok : colors.line,
                },
              ]}
            />
          ))}
        </View>
      </View>

      {/* Link Pending Task */}
      <View style={[styles.linkCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Text style={[styles.sectionSmall, { color: colors.mute }]}>Link to Task (optional):</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.taskChips}
        >
          <Pressable
            onPress={() => setSelectedTaskId(null)}
            style={[
              styles.taskChip,
              {
                backgroundColor: selectedTaskId === null ? colors.accent : colors.bg,
                borderColor: colors.line,
              },
            ]}
          >
            <Text
              style={[
                styles.captionStrong,
                { color: selectedTaskId === null ? colors.onAccent : colors.ink },
              ]}
            >
              Free Deep Work
            </Text>
          </Pressable>
          {pendingTasks.map((t) => {
            const active = selectedTaskId === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setSelectedTaskId(t.id)}
                style={[
                  styles.taskChip,
                  {
                    backgroundColor: active ? colors.accent : colors.bg,
                    borderColor: colors.line,
                  },
                ]}
              >
                <Text
                  style={[styles.captionStrong, { color: active ? colors.onAccent : colors.ink }]}
                  numberOfLines={1}
                >
                  {t.title}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  backBtn: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLeft: { flex: 1 },
  eyebrow: { ...typography.caption },
  title: { ...typography.largeTitle, marginTop: 2 },
  caption: { ...typography.caption, marginTop: 2 },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  timerCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.xl,
    marginBottom: spacing.md,
  },
  ringPreview: {
    width: 204,
    height: 204,
    borderRadius: radius.pill,
    borderWidth: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  clock: { fontSize: 38, fontWeight: '700', letterSpacing: -1 },
  status: { ...typography.caption },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  chip: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { ...typography.bodyStrong },
  actionsRow: { flexDirection: 'row', gap: spacing.sm },
  primaryBtn: {
    minHeight: 46,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  secondaryBtn: {
    minHeight: 46,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  btnText: { ...typography.bodyStrong },
  dotsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sessionDot: { width: 10, height: 10, borderRadius: 99 },
  linkCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  sectionSmall: { ...typography.caption, fontWeight: '600' },
  taskChips: { gap: spacing.xs },
  taskChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    maxWidth: 180,
  },
});
