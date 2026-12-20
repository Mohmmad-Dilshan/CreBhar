import { useRouter } from 'expo-router';
import {
  Clock,
  LayoutDashboard,
  Mic,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CrebharMascot } from '@/components/CrebharMascot';
import { ProgressRing } from '@/components/ProgressRing';
import { ScreenContainer } from '@/components/ScreenContainer';
import { TaskRow } from '@/components/TaskRow';
import { ThemeButton } from '@/components/ThemeButton';
import { EmptyState, InlineBanner } from '@/components/ui';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import {
  buildDailyBrief,
  DEFAULT_QUIET_HOURS,
  loadQuietHoursConfig,
  type QuietHoursConfig,
} from '@/core/briefs';
import { useI18n } from '@/core/i18n';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import {
  formatCurrentMonthYYYYMM,
  formatPaiseToInr,
  rupeesInputToPaise,
} from '@/core/utils/currency';
import { formatHeaderDate, formatLocalDateKey, getGreeting } from '@/core/utils/date';
import { triggerLightHaptic } from '@/core/utils/haptics';
import { summarizeFocusDay, useFocusStore } from '@/features/focus';
import { useHabitsStore } from '@/features/habits';
import { computeWorkspaceMonthSummary, useMoneyStore } from '@/features/money';
import { daysUntilOccurrence, usePlannerStore } from '@/features/planner';
import { partitionTasks, useTasksStore, type TodayRoutineGroupKey } from '@/features/tasks';
import { useVaultStore } from '@/features/vault';
import { VoiceCaptureModal, type VoiceParsedSuggestion } from '@/features/voice';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

function RoutineBlockIcon({ groupKey, color }: { groupKey: TodayRoutineGroupKey; color: string }) {
  if (groupKey === 'morning') return <Sunrise size={15} color={color} />;
  if (groupKey === 'afternoon') return <Sun size={15} color={color} />;
  if (groupKey === 'evening') return <Sunset size={15} color={color} />;
  if (groupKey === 'night') return <Moon size={15} color={color} />;
  return <Clock size={15} color={color} />;
}

export default function TodayScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const tasks = useTasksStore((s) => s.tasks);
  const hydrated = useTasksStore((s) => s.hydrated);
  const error = useTasksStore((s) => s.error);
  const toggleTaskDone = useTasksStore((s) => s.toggleTaskDone);
  const toggleTaskAlarm = useTasksStore((s) => s.toggleTaskAlarm);
  const snoozeTask = useTasksStore((s) => s.snoozeTask);
  const deleteTask = useTasksStore((s) => s.deleteTask);
  const openAddSheet = useTasksStore((s) => s.openAddSheet);
  const openEditSheet = useTasksStore((s) => s.openEditSheet);
  const addTask = useTasksStore((s) => s.addTask);
  const showToast = useTasksStore((s) => s.showToast);
  const clearError = useTasksStore((s) => s.clearError);
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);
  const startFocusTimer = useFocusStore((s) => s.startTimer);
  const focusSessions = useFocusStore((s) => s.sessions);
  const habits = useHabitsStore((s) => s.habits);
  const habitLogs = useHabitsStore((s) => s.logs);
  const accounts = useMoneyStore((s) => s.accounts);
  const transactions = useMoneyStore((s) => s.transactions);
  const addTransaction = useMoneyStore((s) => s.addTransaction);
  const importantDays = usePlannerStore((s) => s.importantDays);
  const documents = useVaultStore((s) => s.documents);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [briefExpanded, setBriefExpanded] = useState(false);
  const [quietHours, setQuietHours] = useState<QuietHoursConfig>(DEFAULT_QUIET_HOURS);

  useEffect(() => {
    void loadQuietHoursConfig().then(setQuietHours);
  }, []);

  const activeWriteWsId = useMemo(() => {
    if (selectedWorkspaceId !== null) return selectedWorkspaceId;
    return workspaces.find((w) => !w.archived)?.id ?? 1;
  }, [selectedWorkspaceId, workspaces]);

  const handleVoiceConfirm = async (suggestion: VoiceParsedSuggestion) => {
    try {
      if (suggestion.kind === 'focus') {
        const mins = suggestion.focusMinutes ?? 25;
        await startFocusTimer({
          mode: mins === 50 ? '50' : mins === 5 ? '5' : mins === 25 ? '25' : 'custom',
          minutes: mins,
          workspaceId: activeWriteWsId,
        });
        showToast(`Focus ${mins} min started`);
        router.push('/focus');
        return;
      }
      if (suggestion.kind === 'money' && suggestion.moneyAmountRupees) {
        const firstAcc = accounts.find((a) => !a.archived);
        if (!firstAcc) {
          router.push('/money');
          return;
        }
        const savedTx = await addTransaction({
          workspaceId: activeWriteWsId,
          accountId: firstAcc.id,
          kind: 'expense',
          amountPaise: rupeesInputToPaise(suggestion.moneyAmountRupees),
          date: formatLocalDateKey(new Date()),
          note: suggestion.moneyNote ?? suggestion.rawText,
        });
        if (savedTx) {
          showToast(`Expense ₹${suggestion.moneyAmountRupees} saved`);
        }
        return;
      }
      if (suggestion.taskSuggestion) {
        const savedTask = await addTask({
          title: suggestion.taskSuggestion.title,
          dayChoice: suggestion.taskSuggestion.dayChoice,
          customDateKey: suggestion.taskSuggestion.dateKey,
          timeHHMM: suggestion.taskSuggestion.timeHHMM ?? '09:00',
          priority: suggestion.taskSuggestion.priority,
          alarmOn: suggestion.taskSuggestion.alarmOn,
          repeatRule: suggestion.taskSuggestion.repeatRule,
          workspaceId: activeWriteWsId,
        });
        if (savedTask) {
          showToast('Task saved from voice');
        }
      }
    } catch {
      showToast('Could not save voice entry. Please try again.');
    }
  };

  const expandedWorkspaceIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const dateLabel = formatHeaderDate();
  const greeting = getGreeting();

  const {
    overdueTasks,
    todayTasks,
    todayRoutineGroups,
    todayPendingCount,
    todayDoneCount,
    todayProgress,
  } = useMemo(
    () => partitionTasks(tasks, new Date(), expandedWorkspaceIds),
    [expandedWorkspaceIds, tasks]
  );

  const doneToday = useMemo(
    () => todayTasks.filter((tItem) => tItem.doneAt !== null),
    [todayTasks]
  );

  const hasAnyTodayOrOverdue = overdueTasks.length > 0 || todayTasks.length > 0;

  const dailyBrief = useMemo(() => {
    const now = new Date();
    const todayKey = formatLocalDateKey(now);
    const activeHabits = habits.filter((h) => !h.archived);
    const doneHabitIds = new Set(
      habitLogs.filter((l) => l.date === todayKey && l.done).map((l) => l.habitId)
    );
    const pendingHabitsCount = activeHabits.filter((h) => !doneHabitIds.has(h.id)).length;
    const focusToday = summarizeFocusDay(focusSessions, todayKey);
    const moneyMonth = computeWorkspaceMonthSummary(
      transactions,
      expandedWorkspaceIds,
      formatCurrentMonthYYYYMM(now)
    );
    const upcomingImp = importantDays
      .map((d) => ({ title: d.title, daysLeft: daysUntilOccurrence(d, now) }))
      .filter(
        (x): x is { title: string; daysLeft: number } => x.daysLeft !== null && x.daysLeft <= 7
      )
      .sort((a, b) => a.daysLeft - b.daysLeft);

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const expiringDocsSoon = documents
      .filter((doc) => doc.expiryDate !== null)
      .map((doc) => {
        const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(doc.expiryDate ?? '');
        if (!parts) return null;
        const dt = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
        const daysLeft = Math.round((dt.getTime() - todayStart.getTime()) / 86400000);
        return daysLeft <= 14 ? { title: doc.title, daysLeft } : null;
      })
      .filter((x): x is { title: string; daysLeft: number } => x !== null);

    return buildDailyBrief({
      now,
      quietHours,
      pendingTodayCount: todayPendingCount,
      doneTodayCount: todayDoneCount,
      overdueCount: overdueTasks.length,
      pendingHabitsCount,
      focusMinutesToday: focusToday.totalMinutes,
      expiringDocsSoon,
      pendingReimbursementInr:
        moneyMonth.pendingReimbursementPaise > 0
          ? formatPaiseToInr(moneyMonth.pendingReimbursementPaise)
          : null,
      upcomingImportantDays: upcomingImp,
    });
  }, [
    documents,
    expandedWorkspaceIds,
    focusSessions,
    habitLogs,
    habits,
    importantDays,
    overdueTasks.length,
    quietHours,
    todayDoneCount,
    todayPendingCount,
    transactions,
  ]);

  return (
    <ScreenContainer withTabBar>
      <View style={styles.header}>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.dateText, { color: colors.mute }]}>
            {dateLabel} · {greeting}
          </Text>
          <Text style={[styles.title, { color: colors.ink }]}>{t('today_title')}</Text>
          <Text style={[styles.subtitle, { color: colors.mute }]}>
            {t('today_pending_summary', { pending: todayPendingCount, done: todayDoneCount })}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={() => {
              void triggerLightHaptic();
              setVoiceOpen(true);
            }}
            accessibilityLabel="Voice capture"
            style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Mic size={18} color={colors.accent} />
          </Pressable>
          <Pressable
            onPress={() => {
              void triggerLightHaptic();
              router.push('/dashboard');
            }}
            accessibilityLabel={t('mod_dashboard_title')}
            style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <LayoutDashboard size={18} color={colors.accent} />
          </Pressable>
          <ThemeButton />
          <ProgressRing progress={todayProgress} />
        </View>
      </View>

      <WorkspaceSwitcher />

      <Pressable
        onPress={() => {
          void triggerLightHaptic();
          setBriefExpanded((prev) => !prev);
        }}
        style={[styles.briefCard, { backgroundColor: colors.card, borderColor: colors.line }]}
      >
        <View style={styles.briefHeader}>
          <Sparkles size={15} color={colors.accent} />
          <Text style={[styles.briefTitle, { color: colors.ink }]}>{dailyBrief.heading}</Text>
          <Text style={[styles.briefBadge, { color: colors.accent }]}>
            {dailyBrief.quietHoursActive ? 'Quiet' : briefExpanded ? 'Hide' : 'Details'}
          </Text>
        </View>
        <Text style={[styles.briefSummary, { color: colors.mute }]}>{dailyBrief.summaryLine}</Text>
        {briefExpanded ? (
          <View style={styles.briefBody}>
            {dailyBrief.bullets.map((b) => (
              <Text key={b} style={[styles.briefSummary, { color: colors.ink }]}>
                • {b}
              </Text>
            ))}
            {dailyBrief.nudges.map((n) => (
              <Text key={n.id} style={[styles.briefNudge, { color: colors.sun }]}>
                {n.title}: {n.detail}
              </Text>
            ))}
          </View>
        ) : null}
      </Pressable>

      <InlineBanner tone="error" message={error} onDismiss={clearError} />

      {hasAnyTodayOrOverdue ? (
        <Pressable
          onPress={() => {
            void triggerLightHaptic();
            openAddSheet('today');
          }}
          accessibilityRole="button"
          accessibilityLabel={t('today_add_first')}
          style={({ pressed }) => [
            styles.quickAddBar,
            {
              backgroundColor: colors.card,
              borderColor: colors.line,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <View style={[styles.quickAddIcon, { backgroundColor: colors.accentTint }]}>
            <Plus size={16} color={colors.accent} strokeWidth={2.5} />
          </View>
          <Text style={[styles.quickAddText, { color: colors.mute }]}>{t('today_add_first')}</Text>
        </Pressable>
      ) : null}

      {!hydrated ? (
        <View
          style={[styles.loadingCard, { backgroundColor: colors.card, borderColor: colors.line }]}
        >
          <Text style={[styles.briefSummary, { color: colors.mute }]}>{t('today_loading')}</Text>
        </View>
      ) : !hasAnyTodayOrOverdue ? (
        <EmptyState
          icon={<CrebharMascot size={46} mood="happy" />}
          title={t('today_empty_title')}
          description={t('today_empty_body')}
          ctaLabel={t('today_add_first')}
          onCtaPress={() => openAddSheet('today')}
        />
      ) : (
        <>
          {overdueTasks.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.bad }]}>
                {t('today_overdue').toUpperCase()} ({overdueTasks.length})
              </Text>
              {overdueTasks.map((task) => (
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
          ) : null}

          {todayRoutineGroups.map((group) => (
            <View key={group.key} style={styles.section}>
              <View style={styles.routineHeader}>
                <RoutineBlockIcon groupKey={group.key} color={colors.mute} />
                <Text style={[styles.routineTitle, { color: colors.mute }]}>
                  {group.title.toUpperCase()}
                </Text>
                <Text style={[styles.routineCount, { color: colors.mute }]}>
                  {group.tasks.length}
                </Text>
              </View>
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
          ))}

          {doneToday.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.mute }]}>
                {t('today_completed').toUpperCase()} ({doneToday.length})
              </Text>
              {doneToday.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onToggleDone={(id) => void toggleTaskDone(id)}
                  onDelete={(id) => void deleteTask(id)}
                  onPress={openEditSheet}
                />
              ))}
            </View>
          ) : null}

          <Text style={[styles.swipeHint, { color: colors.mute }]}>{t('today_hint')}</Text>
        </>
      )}

      <VoiceCaptureModal
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onConfirm={handleVoiceConfirm}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: spacing.md,
    marginBottom: spacing.lg,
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
    gap: spacing.xs,
  },
  actionBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  briefCard: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 4,
  },
  briefHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  briefTitle: { ...typography.bodyStrong, flex: 1 },
  briefBadge: { ...typography.caption, fontWeight: '600' },
  briefSummary: { ...typography.caption },
  briefBody: { marginTop: 4, gap: 3 },
  briefNudge: { ...typography.caption, fontWeight: '600' },
  loadingCard: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.xl,
    alignItems: 'center',
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.section,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  routineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  routineTitle: {
    ...typography.section,
  },
  routineCount: {
    ...typography.caption,
    fontWeight: '600',
  },
  swipeHint: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  quickAddBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.row,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    marginBottom: spacing.md,
  },
  quickAddIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAddText: {
    ...typography.body,
    fontSize: 15,
  },
});
