import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Lightbulb,
  ShieldAlert,
  Target,
  Wallet,
} from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { useVaultScreenProtection } from '@/core/security';
import { useModuleTogglesStore } from '@/core/storage/moduleToggles';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { formatCurrentMonthYYYYMM, formatPaiseToInr } from '@/core/utils/currency';
import { computeGoalProgress, filterGoalsByWorkspaces, useGoalsStore } from '@/features/goals';
import {
  computeAccountMonthSummary,
  computeWorkspaceMonthSummary,
  useMoneyStore,
} from '@/features/money';
import { daysUntilOccurrence, usePlannerStore } from '@/features/planner';
import { partitionTasks, useTasksStore } from '@/features/tasks';
import { useVaultStore } from '@/features/vault';
import { expandWorkspaceIds, useWorkspacesStore } from '@/features/workspaces';

function computeDaysUntilStr(dateStr: string, ref: Date): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return null;
  const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const today = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  return Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

export default function DashboardScreen() {
  useVaultScreenProtection();

  const { colors } = useTheme();
  const router = useRouter();
  const toggles = useModuleTogglesStore((s) => s.toggles);

  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const tasks = useTasksStore((s) => s.tasks);
  const accounts = useMoneyStore((s) => s.accounts);
  const transactions = useMoneyStore((s) => s.transactions);
  const goals = useGoalsStore((s) => s.goals);
  const milestones = useGoalsStore((s) => s.milestones);
  const importantDays = usePlannerStore((s) => s.importantDays);
  const documents = useVaultStore((s) => s.documents);

  const currentMonth = formatCurrentMonthYYYYMM();
  const nowRef = useMemo(() => new Date(), []);

  const expandedIds = useMemo(
    () => expandWorkspaceIds(selectedWorkspaceId, workspaces),
    [selectedWorkspaceId, workspaces]
  );

  const selectedWsName = useMemo(() => {
    if (selectedWorkspaceId === null) return 'All Workspaces';
    return workspaces.find((w) => w.id === selectedWorkspaceId)?.name ?? 'Workspace';
  }, [selectedWorkspaceId, workspaces]);

  const taskSummary = useMemo(
    () => partitionTasks(tasks, nowRef, expandedIds),
    [expandedIds, nowRef, tasks]
  );

  const moneySummary = useMemo(
    () => computeWorkspaceMonthSummary(transactions, expandedIds, currentMonth),
    [currentMonth, expandedIds, transactions]
  );

  const totalNetBalancePaise = useMemo(() => {
    return accounts
      .filter((a) => !a.archived)
      .reduce(
        (acc, a) => acc + computeAccountMonthSummary(a, transactions, currentMonth).closingPaise,
        0
      );
  }, [accounts, currentMonth, transactions]);

  const activeGoals = useMemo(
    () => filterGoalsByWorkspaces(goals, expandedIds).filter((g) => g.status === 'active'),
    [expandedIds, goals]
  );

  const avgGoalPercent = useMemo(() => {
    if (activeGoals.length === 0) return 0;
    const sum = activeGoals.reduce((acc, g) => {
      const ms = milestones.filter((m) => m.goalId === g.id);
      return acc + computeGoalProgress(g, ms).overallPercent;
    }, 0);
    return Math.round(sum / activeGoals.length);
  }, [activeGoals, milestones]);

  const next7ImportantDays = useMemo(() => {
    return importantDays
      .filter((d) => !expandedIds || d.workspaceId === null || expandedIds.includes(d.workspaceId))
      .map((item) => ({ item, daysLeft: daysUntilOccurrence(item, nowRef) }))
      .filter(
        (x): x is { item: typeof x.item; daysLeft: number } =>
          x.daysLeft !== null && x.daysLeft <= 7
      )
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [expandedIds, importantDays, nowRef]);

  const expiringDocs = useMemo(() => {
    return documents
      .filter((d) => d.expiryDate !== null)
      .map((doc) => ({ doc, daysLeft: computeDaysUntilStr(doc.expiryDate!, nowRef) }))
      .filter(
        (x): x is { doc: typeof x.doc; daysLeft: number } => x.daysLeft !== null && x.daysLeft <= 60
      )
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [documents, nowRef]);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
          <ArrowLeft size={20} color={colors.ink} />
        </Pressable>
        <View style={styles.flexOne}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>{selectedWsName}</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Dashboard</Text>
        </View>
      </View>

      <WorkspaceSwitcher />

      {/* Tasks & Goals KPI Row */}
      <View style={styles.kpiRow}>
        <Pressable
          onPress={() => router.push('/(tabs)')}
          style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.line }]}
        >
          <CheckCircle2 size={18} color={colors.accent} />
          <Text style={[styles.kpiVal, { color: colors.ink }]}>
            {taskSummary.todayDoneCount}/
            {taskSummary.todayDoneCount + taskSummary.todayPendingCount}
          </Text>
          <Text style={[styles.caption, { color: colors.mute }]}>
            Aaj tasks ({taskSummary.overdueTasks.length} overdue)
          </Text>
        </Pressable>

        {toggles.goals ? (
          <Pressable
            onPress={() => router.push('/goals')}
            style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Target size={18} color={colors.ok} />
            <Text style={[styles.kpiVal, { color: colors.ink }]}>{avgGoalPercent}%</Text>
            <Text style={[styles.caption, { color: colors.mute }]}>
              {activeGoals.length} active goals
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Money Card */}
      {toggles.money ? (
        <Pressable
          onPress={() => router.push('/money')}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.rowGap}>
              <Wallet size={18} color={colors.accent} />
              <Text style={[styles.cardTitle, { color: colors.ink }]}>Money ({currentMonth})</Text>
            </View>
            <Text style={[styles.captionStrong, { color: colors.accent }]}>Open Ledger</Text>
          </View>

          <View style={styles.moneyGrid}>
            <View style={styles.moneyCol}>
              <Text style={[styles.caption, { color: colors.mute }]}>Income</Text>
              <Text style={[styles.bodyStrong, { color: colors.ok }]}>
                {formatPaiseToInr(moneySummary.incomePaise, { showSign: true })}
              </Text>
            </View>
            <View style={styles.moneyCol}>
              <Text style={[styles.caption, { color: colors.mute }]}>Expense</Text>
              <Text style={[styles.bodyStrong, { color: colors.bad }]}>
                {formatPaiseToInr(-moneySummary.expensePaise)}
              </Text>
            </View>
            <View style={styles.moneyCol}>
              <Text style={[styles.caption, { color: colors.mute }]}>Total Balance</Text>
              <Text style={[styles.bodyStrong, { color: colors.ink }]}>
                {formatPaiseToInr(totalNetBalancePaise)}
              </Text>
            </View>
          </View>

          {moneySummary.pendingReimbursementPaise > 0 ? (
            <Text style={[styles.captionStrong, { color: colors.sun }]}>
              Pending reimbursement: {formatPaiseToInr(moneySummary.pendingReimbursementPaise)}
            </Text>
          ) : null}
        </Pressable>
      ) : null}

      {/* Next 7 Days Important Days */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <View style={styles.rowBetween}>
          <View style={styles.rowGap}>
            <CalendarClock size={18} color={colors.sun} />
            <Text style={[styles.cardTitle, { color: colors.ink }]}>Agle 7 Din</Text>
          </View>
          <Pressable onPress={() => router.push('/(tabs)/plan')}>
            <Text style={[styles.captionStrong, { color: colors.accent }]}>Calendar</Text>
          </Pressable>
        </View>
        {next7ImportantDays.length === 0 ? (
          <Text style={[styles.caption, { color: colors.mute }]}>
            Agle 7 dino me koi Important Day nahi hai.
          </Text>
        ) : (
          next7ImportantDays.map(({ item, daysLeft }) => (
            <View key={item.id} style={[styles.listRow, { borderColor: colors.line }]}>
              <Text style={[styles.bodyStrong, { color: colors.ink }]}>{item.title}</Text>
              <Text
                style={[styles.captionStrong, { color: daysLeft === 0 ? colors.bad : colors.sun }]}
              >
                {daysLeft === 0 ? 'Aaj' : `${daysLeft}d`}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* Expiring Docs (60 days) */}
      <Pressable
        onPress={() => router.push('/vault')}
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
      >
        <View style={styles.rowBetween}>
          <View style={styles.rowGap}>
            <ShieldAlert size={18} color={expiringDocs.length > 0 ? colors.sun : colors.ok} />
            <Text style={[styles.cardTitle, { color: colors.ink }]}>Expiring Documents</Text>
          </View>
          <Text style={[styles.captionStrong, { color: colors.accent }]}>Vault</Text>
        </View>
        {expiringDocs.length === 0 ? (
          <Text style={[styles.caption, { color: colors.mute }]}>
            Agle 60 dino me koi document expire nahi ho raha.
          </Text>
        ) : (
          expiringDocs.slice(0, 5).map(({ doc, daysLeft }) => (
            <View key={doc.id} style={[styles.listRow, { borderColor: colors.line }]}>
              <Text style={[styles.bodyStrong, { color: colors.ink }]}>{doc.title}</Text>
              <Text
                style={[styles.captionStrong, { color: daysLeft <= 7 ? colors.bad : colors.sun }]}
              >
                {daysLeft < 0 ? 'Expired' : `${daysLeft}d left`}
              </Text>
            </View>
          ))
        )}
      </Pressable>

      {/* Quick Module Shortcuts */}
      <View style={styles.shortcutRow}>
        {toggles.ideas ? (
          <Pressable
            onPress={() => router.push('/ideas')}
            style={[styles.shortcutBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Lightbulb size={16} color={colors.accent} />
            <Text style={[styles.captionStrong, { color: colors.ink }]}>Ideas</Text>
          </Pressable>
        ) : null}
        {toggles.notes ? (
          <Pressable
            onPress={() => router.push('/notes')}
            style={[styles.shortcutBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <FileText size={16} color={colors.accent} />
            <Text style={[styles.captionStrong, { color: colors.ink }]}>Notes</Text>
          </Pressable>
        ) : null}
        {toggles.checklists ? (
          <Pressable
            onPress={() => router.push('/checklists')}
            style={[styles.shortcutBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <ClipboardCheck size={16} color={colors.accent} />
            <Text style={[styles.captionStrong, { color: colors.ink }]}>Checklists</Text>
          </Pressable>
        ) : null}
      </View>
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
  kpiRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  kpiCard: {
    flex: 1,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.md,
    gap: 4,
  },
  kpiVal: { ...typography.title2 },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  cardTitle: { ...typography.section },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  moneyGrid: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  moneyCol: { flex: 1, gap: 2 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  shortcutRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  shortcutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});
