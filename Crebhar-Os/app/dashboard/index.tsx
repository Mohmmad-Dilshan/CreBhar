import { useRouter } from 'expo-router';
import {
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
import { AppHeader, GroupedSection, IconSquircle, ListRow } from '@/components/ui';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { useI18n } from '@/core/i18n';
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
  const { t } = useI18n();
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
      <AppHeader
        subtitle={selectedWsName}
        title={t('mod_dashboard_title')}
        backLabel={t('common_back')}
      />

      <WorkspaceSwitcher />

      <View style={styles.kpiRow}>
        <Pressable
          onPress={() => router.push('/(tabs)')}
          style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.line }]}
        >
          <IconSquircle bg={colors.accentTint} size={36}>
            <CheckCircle2 size={18} color={colors.accent} />
          </IconSquircle>
          <Text style={[styles.kpiVal, { color: colors.ink }]}>
            {taskSummary.todayDoneCount}/
            {taskSummary.todayDoneCount + taskSummary.todayPendingCount}
          </Text>
          <Text style={[styles.caption, { color: colors.mute }]}>
            {t('today_title')} ({taskSummary.overdueTasks.length} overdue)
          </Text>
        </Pressable>

        {toggles.goals ? (
          <Pressable
            onPress={() => router.push('/goals')}
            style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <IconSquircle bg={`${colors.ok}1F`} size={36}>
              <Target size={18} color={colors.ok} />
            </IconSquircle>
            <Text style={[styles.kpiVal, { color: colors.ink }]}>{avgGoalPercent}%</Text>
            <Text style={[styles.caption, { color: colors.mute }]}>
              {activeGoals.length} active goals
            </Text>
          </Pressable>
        ) : null}
      </View>

      {toggles.money ? (
        <GroupedSection title={`${t('mod_money_title')} · ${currentMonth}`}>
          <ListRow
            icon={<Wallet size={17} color={colors.ok} />}
            iconBg={`${colors.ok}1F`}
            title="Total Balance"
            subtitle={`In ${formatPaiseToInr(moneySummary.incomePaise, { showSign: true })} · Out ${formatPaiseToInr(-moneySummary.expensePaise)}`}
            rightText={formatPaiseToInr(totalNetBalancePaise)}
            showChevron
            showDivider={moneySummary.pendingReimbursementPaise > 0}
            onPress={() => router.push('/money')}
          />
          {moneySummary.pendingReimbursementPaise > 0 ? (
            <ListRow
              title="Pending Reimbursements"
              rightText={formatPaiseToInr(moneySummary.pendingReimbursementPaise)}
              showDivider={false}
              onPress={() => router.push('/money')}
            />
          ) : null}
        </GroupedSection>
      ) : null}

      <GroupedSection title="Next 7 Days">
        {next7ImportantDays.length === 0 ? (
          <ListRow
            icon={<CalendarClock size={17} color={colors.sun} />}
            iconBg={`${colors.sun}1F`}
            title="No upcoming dates"
            subtitle="Tap to open calendar"
            showChevron
            showDivider={false}
            onPress={() => router.push('/(tabs)/plan')}
          />
        ) : (
          next7ImportantDays.map(({ item, daysLeft }, idx) => (
            <ListRow
              key={item.id}
              icon={<CalendarClock size={17} color={daysLeft === 0 ? colors.bad : colors.sun} />}
              iconBg={`${daysLeft === 0 ? colors.bad : colors.sun}1F`}
              title={item.title}
              subtitle={item.date}
              rightText={daysLeft === 0 ? t('today_title') : `${daysLeft}d`}
              showDivider={idx < next7ImportantDays.length - 1}
              onPress={() => router.push('/(tabs)/plan')}
            />
          ))
        )}
      </GroupedSection>

      <GroupedSection title="Expiring Documents">
        {expiringDocs.length === 0 ? (
          <ListRow
            icon={<ShieldAlert size={17} color={colors.ok} />}
            iconBg={`${colors.ok}1F`}
            title="All documents current"
            subtitle="Nothing expiring within 60 days"
            showChevron
            showDivider={false}
            onPress={() => router.push('/vault')}
          />
        ) : (
          expiringDocs
            .slice(0, 5)
            .map(({ doc, daysLeft }, idx, arr) => (
              <ListRow
                key={doc.id}
                icon={<ShieldAlert size={17} color={daysLeft <= 7 ? colors.bad : colors.sun} />}
                iconBg={`${daysLeft <= 7 ? colors.bad : colors.sun}1F`}
                title={doc.title}
                subtitle={doc.expiryDate ?? undefined}
                rightText={daysLeft < 0 ? 'Expired' : `${daysLeft}d`}
                showDivider={idx < arr.length - 1}
                onPress={() => router.push('/vault')}
              />
            ))
        )}
      </GroupedSection>

      <View style={styles.shortcutRow}>
        {toggles.ideas ? (
          <Pressable
            onPress={() => router.push('/ideas')}
            style={[styles.shortcutBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <Lightbulb size={16} color={colors.accent} />
            <Text style={[styles.captionStrong, { color: colors.ink }]}>
              {t('mod_ideas_title')}
            </Text>
          </Pressable>
        ) : null}
        {toggles.notes ? (
          <Pressable
            onPress={() => router.push('/notes')}
            style={[styles.shortcutBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <FileText size={16} color={colors.accent} />
            <Text style={[styles.captionStrong, { color: colors.ink }]}>
              {t('mod_notes_title')}
            </Text>
          </Pressable>
        ) : null}
        {toggles.checklists ? (
          <Pressable
            onPress={() => router.push('/checklists')}
            style={[styles.shortcutBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <ClipboardCheck size={16} color={colors.accent} />
            <Text style={[styles.captionStrong, { color: colors.ink }]}>
              {t('mod_checklists_title')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  kpiCard: {
    flex: 1,
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: 6,
  },
  kpiVal: { ...typography.title2, marginTop: 2 },
  caption: { ...typography.caption },
  captionStrong: { ...typography.caption, fontWeight: '600' },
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
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});
