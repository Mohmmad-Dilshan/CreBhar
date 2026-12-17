import { useRouter } from 'expo-router';
import { ArrowLeft, MoonStar, Sparkles } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';

import { ScreenContainer } from '@/components/ScreenContainer';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { formatLocalDateKey } from '@/core/utils/date';
import { useFocusStore, summarizeFocusDay } from '@/features/focus';
import { buildLast7DaysHabitSeries, findBestDayOfWeek, useHabitsStore } from '@/features/habits';
import { useTasksStore } from '@/features/tasks';

const NIGHT_TIMES: { hour: number; minute: number; label: string }[] = [
  { hour: 21, minute: 0, label: '9:00 PM' },
  { hour: 21, minute: 30, label: '9:30 PM' },
  { hour: 22, minute: 0, label: '10:00 PM' },
  { hour: 22, minute: 30, label: '10:30 PM' },
];

export default function StatsScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const habits = useHabitsStore((s) => s.habits);
  const logs = useHabitsStore((s) => s.logs);
  const nightReview = useHabitsStore((s) => s.nightReview);
  const configureNightReview = useHabitsStore((s) => s.configureNightReview);
  const tasks = useTasksStore((s) => s.tasks);
  const focusSessions = useFocusStore((s) => s.sessions);

  const todayKey = formatLocalDateKey(new Date());

  const habitSeries = useMemo(() => buildLast7DaysHabitSeries(habits, logs), [habits, logs]);
  const bestHabitDay = useMemo(() => findBestDayOfWeek(habitSeries), [habitSeries]);

  const tasksDoneWeek = useMemo(() => {
    const startKey = habitSeries[0]?.dateKey ?? todayKey;
    return tasks.filter((t) => t.doneAt !== null && t.doneAt.slice(0, 10) >= startKey).length;
  }, [habitSeries, tasks, todayKey]);

  const todayFocus = useMemo(
    () => summarizeFocusDay(focusSessions, todayKey),
    [focusSessions, todayKey]
  );

  const maxBar = useMemo(
    () => Math.max(1, ...habitSeries.map((p) => p.completedCount)),
    [habitSeries]
  );

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <View style={styles.flexOne}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Weekly Insights</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Stats &amp; Review</Text>
        </View>
      </View>

      {/* Summary KPIs */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Text style={[styles.kpiNum, { color: colors.accent }]}>{tasksDoneWeek}</Text>
          <Text style={[styles.caption, { color: colors.mute }]}>Tasks done (7d)</Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Text style={[styles.kpiNum, { color: colors.ok }]}>{todayFocus.totalMinutes}m</Text>
          <Text style={[styles.caption, { color: colors.mute }]}>Focus today</Text>
        </View>
      </View>

      {/* 7-Day Habits SVG Bar Chart */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Text style={[styles.cardTitle, { color: colors.ink }]}>7-Day Habits Activity</Text>
        <View style={styles.chartWrap}>
          <Svg width="100%" height={150} viewBox="0 0 320 150">
            {habitSeries.map((pt, idx) => {
              const barH = Math.round((pt.completedCount / maxBar) * 90);
              const x = 14 + idx * 44;
              const y = 112 - barH;
              return (
                <ReactFragmentSvgGroup
                  key={pt.dateKey}
                  x={x}
                  y={y}
                  barH={barH}
                  label={pt.label}
                  count={pt.completedCount}
                  fillColor={pt.dateKey === todayKey ? colors.accent : colors.ok}
                  textColor={colors.mute}
                />
              );
            })}
          </Svg>
        </View>
        {bestHabitDay ? (
          <View style={styles.rowGap}>
            <Sparkles size={15} color={colors.sun} />
            <Text style={[styles.caption, { color: colors.ink }]}>
              Best day: {bestHabitDay.label} ({bestHabitDay.completedCount} habits done)
            </Text>
          </View>
        ) : (
          <Text style={[styles.caption, { color: colors.mute }]}>
            Habits complete karte hi aapka best day aur chart dikhega.
          </Text>
        )}
      </View>

      {/* Night Review Scheduler */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <View style={styles.rowBetween}>
          <View style={styles.rowGap}>
            <MoonStar size={18} color={colors.accent} />
            <View>
              <Text style={[styles.bodyStrong, { color: colors.ink }]}>Daily Night Review</Text>
              <Text style={[styles.caption, { color: colors.mute }]}>
                Raat me habits &amp; kal ka plan check karne ka reminder
              </Text>
            </View>
          </View>
          <Switch
            value={nightReview.enabled}
            onValueChange={(enabled) =>
              void configureNightReview({
                enabled,
                hour: nightReview.hour,
                minute: nightReview.minute,
              })
            }
          />
        </View>

        <View style={styles.timesRow}>
          {NIGHT_TIMES.map((t) => {
            const active = nightReview.hour === t.hour && nightReview.minute === t.minute;
            return (
              <Pressable
                key={t.label}
                onPress={() =>
                  void configureNightReview({
                    enabled: true,
                    hour: t.hour,
                    minute: t.minute,
                  })
                }
                style={[
                  styles.timeChip,
                  {
                    backgroundColor: active ? colors.accent : colors.bg,
                    borderColor: colors.line,
                  },
                ]}
              >
                <Text
                  style={[styles.captionStrong, { color: active ? colors.onAccent : colors.ink }]}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScreenContainer>
  );
}

function ReactFragmentSvgGroup({
  x,
  y,
  barH,
  label,
  count,
  fillColor,
  textColor,
}: {
  x: number;
  y: number;
  barH: number;
  label: string;
  count: number;
  fillColor: string;
  textColor: string;
}) {
  return (
    <>
      <SvgText
        x={x + 12}
        y={Math.max(14, y - 5)}
        fontSize="11"
        fill={textColor}
        textAnchor="middle"
      >
        {String(count)}
      </SvgText>
      <Rect x={x} y={y} width={24} height={Math.max(4, barH)} rx={6} fill={fillColor} />
      <SvgText x={x + 12} y={136} fontSize="11" fill={textColor} textAnchor="middle">
        {label}
      </SvgText>
    </>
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
  kpiRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  kpiCard: {
    flex: 1,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.md,
    gap: 2,
  },
  kpiNum: { ...typography.largeTitle },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  cardTitle: { ...typography.title2 },
  chartWrap: { alignItems: 'center' },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flex: 1 },
  timesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  timeChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
});
