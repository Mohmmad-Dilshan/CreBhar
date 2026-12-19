import { File, Paths } from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Archive,
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FolderPlus,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Trash2,
  Wallet,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { AppHeader, ConfirmSheet, FormSheet, InlineBanner } from '@/components/ui';
import { WorkspaceSwitcher } from '@/components/WorkspaceSwitcher';
import { useI18n } from '@/core/i18n';
import { useVaultScreenProtection } from '@/core/security';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import {
  formatCurrentMonthYYYYMM,
  formatPaiseToInr,
  getMonthDateBounds,
  rupeesInputToPaise,
  shiftMonthYYYYMM,
} from '@/core/utils/currency';
import { formatLocalDateKey } from '@/core/utils/date';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';
import { shareLocalFile } from '@/core/utils/printPdf';
import {
  buildTransactionsCsv,
  computeAccountMonthSummary,
  computeBudgetProgress,
  computeCategoryBreakdown,
  computeTopExpenses,
  computeWorkspaceMonthSummary,
  computeYearMonthlyBars,
  filterTransactionsByDateRange,
  filterTransactionsByWorkspaces,
  useMoneyStore,
  type AccountType,
  type LoanDirection,
  type TransactionKind,
} from '@/features/money';
import { useWorkspacesStore, type WorkspaceKind } from '@/features/workspaces';

type MoneyTab = 'overview' | 'tx' | 'budgets' | 'loans' | 'reports';

export default function MoneyScreen() {
  useVaultScreenProtection();

  const { colors } = useTheme();
  const { t } = useI18n();

  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const categories = useWorkspacesStore((s) => s.categories);
  const selectedWorkspaceId = useWorkspacesStore((s) => s.selectedWorkspaceId);
  const hydrateWorkspaces = useWorkspacesStore((s) => s.hydrate);
  const addWorkspace = useWorkspacesStore((s) => s.addWorkspace);

  const accounts = useMoneyStore((s) => s.accounts);
  const transactions = useMoneyStore((s) => s.transactions);
  const budgets = useMoneyStore((s) => s.budgets);
  const bills = useMoneyStore((s) => s.bills);
  const loans = useMoneyStore((s) => s.loans);
  const error = useMoneyStore((s) => s.error);
  const hydrateMoney = useMoneyStore((s) => s.hydrate);
  const addAccount = useMoneyStore((s) => s.addAccount);
  const archiveAccount = useMoneyStore((s) => s.archiveAccount);
  const addTransaction = useMoneyStore((s) => s.addTransaction);
  const updateTransaction = useMoneyStore((s) => s.updateTransaction);
  const toggleReimbursed = useMoneyStore((s) => s.toggleReimbursed);
  const deleteTransaction = useMoneyStore((s) => s.deleteTransaction);
  const saveBudget = useMoneyStore((s) => s.saveBudget);
  const deleteBudget = useMoneyStore((s) => s.deleteBudget);
  const addBill = useMoneyStore((s) => s.addBill);
  const updateBill = useMoneyStore((s) => s.updateBill);
  const toggleBillPaid = useMoneyStore((s) => s.toggleBillPaid);
  const deleteBill = useMoneyStore((s) => s.deleteBill);
  const addLoan = useMoneyStore((s) => s.addLoan);
  const updateLoan = useMoneyStore((s) => s.updateLoan);
  const toggleLoanSettled = useMoneyStore((s) => s.toggleLoanSettled);
  const deleteLoan = useMoneyStore((s) => s.deleteLoan);
  const clearError = useMoneyStore((s) => s.clearError);

  useEffect(() => {
    void hydrateWorkspaces();
    void hydrateMoney();
  }, [hydrateMoney, hydrateWorkspaces]);

  const [tab, setTab] = useState<MoneyTab>('overview');
  const [month, setMonth] = useState(formatCurrentMonthYYYYMM());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [accModalOpen, setAccModalOpen] = useState(false);
  const [wsModalOpen, setWsModalOpen] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [loanModalOpen, setLoanModalOpen] = useState(false);
  const [editingTxId, setEditingTxId] = useState<number | null>(null);
  const [editingBillId, setEditingBillId] = useState<number | null>(null);
  const [editingLoanId, setEditingLoanId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'tx' | 'bill' | 'loan' | 'budget' | 'account';
    id: number;
    label: string;
  } | null>(null);

  // Tx form
  const [txKind, setTxKind] = useState<TransactionKind>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txWsId, setTxWsId] = useState<number | null>(null);
  const [txAccId, setTxAccId] = useState<number | null>(null);
  const [txTransferAccId, setTxTransferAccId] = useState<number | null>(null);
  const [txCatId, setTxCatId] = useState<number | null>(null);
  const [txDate, setTxDate] = useState(formatLocalDateKey());
  const [txNote, setTxNote] = useState('');
  const [txReimbursable, setTxReimbursable] = useState(false);

  // Account form
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<AccountType>('bank');
  const [accOpening, setAccOpening] = useState('0');

  // Workspace form
  const [wsName, setWsName] = useState('');
  const [wsKind, setWsKind] = useState<WorkspaceKind>('office');
  const [wsParentId, setWsParentId] = useState<number | null>(null);

  // Budget & Bill & Loan forms
  const [budCatId, setBudCatId] = useState<number | null>(null);
  const [budLimit, setBudLimit] = useState('');
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDay, setBillDueDay] = useState('5');
  const [loanPerson, setLoanPerson] = useState('');
  const [loanDir, setLoanDir] = useState<LoanDirection>('given');
  const [loanAmount, setLoanAmount] = useState('');

  const activeWorkspaces = useMemo(() => workspaces.filter((w) => !w.archived), [workspaces]);
  const activeAccounts = useMemo(() => accounts.filter((a) => !a.archived), [accounts]);

  const expandedWorkspaceIds = useMemo(() => {
    if (selectedWorkspaceId === null) return null;
    const children = activeWorkspaces
      .filter((w) => w.parentId === selectedWorkspaceId)
      .map((w) => w.id);
    return [selectedWorkspaceId, ...children];
  }, [activeWorkspaces, selectedWorkspaceId]);

  const workspaceNameById = useMemo(() => {
    const m = new Map<number, string>();
    workspaces.forEach((w) => m.set(w.id, w.name));
    return m;
  }, [workspaces]);

  const accountNameById = useMemo(() => {
    const m = new Map<number, string>();
    accounts.forEach((a) => m.set(a.id, a.name));
    return m;
  }, [accounts]);

  const categoryNameById = useMemo(() => {
    const m = new Map<number, string>();
    categories.forEach((c) => m.set(c.id, c.name));
    return m;
  }, [categories]);

  const accountSummaries = useMemo(
    () => activeAccounts.map((acc) => computeAccountMonthSummary(acc, transactions, month)),
    [activeAccounts, month, transactions]
  );

  const totalAccountsClosingPaise = useMemo(
    () => accountSummaries.reduce((sum, s) => sum + s.closingPaise, 0),
    [accountSummaries]
  );

  const workspaceSummary = useMemo(
    () => computeWorkspaceMonthSummary(transactions, expandedWorkspaceIds, month),
    [expandedWorkspaceIds, month, transactions]
  );

  const monthBounds = useMemo(() => getMonthDateBounds(month), [month]);

  const monthTransactions = useMemo(() => {
    const byWs = filterTransactionsByWorkspaces(transactions, expandedWorkspaceIds);
    return filterTransactionsByDateRange(byWs, monthBounds.start, monthBounds.end);
  }, [expandedWorkspaceIds, monthBounds.end, monthBounds.start, transactions]);

  const pendingReimbursements = useMemo(() => {
    const byWs = filterTransactionsByWorkspaces(transactions, expandedWorkspaceIds);
    return byWs.filter((t) => t.kind === 'expense' && t.reimbursable && t.reimbursedAt === null);
  }, [expandedWorkspaceIds, transactions]);

  const scopedBudgets = useMemo(() => {
    const allowed = expandedWorkspaceIds ? new Set(expandedWorkspaceIds) : null;
    return budgets.filter(
      (b) => b.month === month && (allowed === null || allowed.has(b.workspaceId))
    );
  }, [budgets, expandedWorkspaceIds, month]);

  const scopedBills = useMemo(() => {
    const allowed = expandedWorkspaceIds ? new Set(expandedWorkspaceIds) : null;
    return bills.filter((b) => allowed === null || allowed.has(b.workspaceId));
  }, [bills, expandedWorkspaceIds]);

  const scopedLoans = useMemo(() => {
    const allowed = expandedWorkspaceIds ? new Set(expandedWorkspaceIds) : null;
    return loans.filter((l) => allowed === null || allowed.has(l.workspaceId));
  }, [expandedWorkspaceIds, loans]);

  const topExpenses = useMemo(
    () => computeTopExpenses(transactions, expandedWorkspaceIds, month, 5),
    [expandedWorkspaceIds, month, transactions]
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(transactions, expandedWorkspaceIds, month),
    [expandedWorkspaceIds, month, transactions]
  );

  const yearBars = useMemo(() => {
    const yearNum = Number(month.slice(0, 4)) || new Date().getFullYear();
    return computeYearMonthlyBars(transactions, expandedWorkspaceIds, yearNum);
  }, [expandedWorkspaceIds, month, transactions]);

  const maxYearVal = useMemo(() => {
    let m = 100;
    yearBars.forEach((b) => {
      if (b.incomePaise > m) m = b.incomePaise;
      if (b.expensePaise > m) m = b.expensePaise;
    });
    return m;
  }, [yearBars]);

  const effectiveTxWsId = txWsId ?? selectedWorkspaceId ?? activeWorkspaces[0]?.id ?? null;

  const txCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          c.workspaceId === effectiveTxWsId &&
          (txKind === 'income' ? c.kind === 'income' : c.kind === 'expense')
      ),
    [categories, effectiveTxWsId, txKind]
  );

  const handleOpenAddTx = () => {
    setFormError(null);
    clearError();
    setEditingTxId(null);
    setTxWsId(selectedWorkspaceId ?? activeWorkspaces[0]?.id ?? null);
    setTxAccId(activeAccounts[0]?.id ?? null);
    setTxTransferAccId(activeAccounts[1]?.id ?? null);
    setTxAmount('');
    setTxNote('');
    setTxDate(formatLocalDateKey());
    setTxReimbursable(false);
    setTxModalOpen(true);
  };

  const handleSaveTx = async () => {
    setFormError(null);
    clearError();
    try {
      const amountPaise = rupeesInputToPaise(txAmount);
      if (editingTxId !== null) {
        const updated = await updateTransaction(editingTxId, {
          amountPaise,
          date: txDate,
          note: txNote,
          reimbursable: txKind === 'expense' ? txReimbursable : false,
        });
        if (updated) {
          void triggerLightHaptic();
          setEditingTxId(null);
          setTxModalOpen(false);
          setStatusMsg('Transaction updated');
        } else {
          setFormError(useMoneyStore.getState().error ?? 'Could not update entry.');
        }
        return;
      }
      if (!effectiveTxWsId) {
        setFormError('Create a workspace first.');
        return;
      }
      const accId = txAccId ?? activeAccounts[0]?.id;
      if (!accId) {
        setFormError('Add an account first under Overview.');
        return;
      }
      if (txKind === 'transfer' && (!txTransferAccId || txTransferAccId === accId)) {
        setFormError('Pick a different destination account for transfer.');
        return;
      }
      const created = await addTransaction({
        workspaceId: effectiveTxWsId,
        accountId: accId,
        kind: txKind,
        amountPaise,
        categoryId: txKind === 'transfer' ? null : (txCatId ?? txCategories[0]?.id ?? null),
        date: txDate,
        note: txNote,
        reimbursable: txKind === 'expense' ? txReimbursable : false,
        transferAccountId: txKind === 'transfer' ? txTransferAccId : null,
      });
      if (created) {
        void triggerLightHaptic();
        setTxModalOpen(false);
        setStatusMsg('Transaction saved');
      } else {
        setFormError(useMoneyStore.getState().error ?? 'Could not save entry.');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Enter a valid amount (e.g. 250).');
    }
  };

  const handleExportCsv = async () => {
    try {
      const csv = buildTransactionsCsv({
        transactions: monthTransactions,
        workspaceNameById,
        accountNameById,
        categoryNameById,
      });
      if (Platform.OS === 'web') return;
      const file = new File(Paths.cache, `crebhar-money-${month}.csv`);
      if (file.exists) file.delete();
      file.create({ intermediates: true, overwrite: true });
      file.write(csv);
      await shareLocalFile(file.uri, 'text/csv', `Money CSV (${month})`);
      setStatusMsg('Money CSV export ready');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'CSV export failed.');
    }
  };

  const handleCreateAccount = async () => {
    setFormError(null);
    clearError();
    try {
      const openingPaise =
        !accOpening.trim() || accOpening.trim() === '0' ? 0 : rupeesInputToPaise(accOpening);
      const created = await addAccount({
        name: accName,
        type: accType,
        openingPaise,
        openingDate: formatLocalDateKey(),
      });
      if (created) {
        void triggerLightHaptic();
        setAccName('');
        setAccOpening('0');
        setAccModalOpen(false);
        setStatusMsg('Account added');
      } else {
        setFormError(useMoneyStore.getState().error ?? 'Could not add account.');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Check account name and opening balance.');
    }
  };

  const handleCreateWorkspace = async () => {
    setFormError(null);
    const created = await addWorkspace({
      name: wsName,
      kind: wsKind,
      parentId: wsParentId,
    });
    if (created) {
      void triggerLightHaptic();
      setWsName('');
      setWsParentId(null);
      setWsModalOpen(false);
      setStatusMsg('Workspace created');
    } else {
      setFormError(useWorkspacesStore.getState().error ?? 'Could not create workspace.');
    }
  };

  const handleSaveBudget = async () => {
    setFormError(null);
    clearError();
    const wsId = selectedWorkspaceId ?? activeWorkspaces[0]?.id;
    const catId =
      budCatId ??
      categories.find((c) => c.workspaceId === wsId && c.kind === 'expense')?.id ??
      categories.find((c) => c.kind === 'expense')?.id;
    if (!wsId || !catId) {
      setFormError('No expense category found. Create a workspace first.');
      return;
    }
    try {
      const limitPaise = rupeesInputToPaise(budLimit);
      const saved = await saveBudget({ workspaceId: wsId, categoryId: catId, month, limitPaise });
      if (saved) {
        void triggerLightHaptic();
        setBudLimit('');
        setBudgetModalOpen(false);
        setStatusMsg('Budget saved');
      } else {
        setFormError(useMoneyStore.getState().error ?? 'Could not save budget.');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Enter a valid budget amount.');
    }
  };

  const handleSaveBill = async () => {
    setFormError(null);
    clearError();
    try {
      const amountPaise = rupeesInputToPaise(billAmount);
      if (editingBillId !== null) {
        const updated = await updateBill(editingBillId, {
          name: billName,
          amountPaise,
          dueDay: Number(billDueDay) || 1,
        });
        if (updated) {
          void triggerLightHaptic();
          setEditingBillId(null);
          setBillName('');
          setBillAmount('');
          setBillModalOpen(false);
          setStatusMsg('Bill updated');
        } else {
          setFormError(useMoneyStore.getState().error ?? 'Could not update bill.');
        }
        return;
      }
      const wsId = selectedWorkspaceId ?? activeWorkspaces[0]?.id;
      if (!wsId) {
        setFormError('Create a workspace first.');
        return;
      }
      const created = await addBill({
        workspaceId: wsId,
        name: billName,
        amountPaise,
        dueDay: Number(billDueDay) || 1,
        alarmOn: true,
      });
      if (created) {
        void triggerLightHaptic();
        setBillName('');
        setBillAmount('');
        setBillModalOpen(false);
        setStatusMsg('Bill added');
      } else {
        setFormError(useMoneyStore.getState().error ?? 'Could not save bill.');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Check bill name and amount.');
    }
  };

  const handleSaveLoan = async () => {
    setFormError(null);
    clearError();
    try {
      const amountPaise = rupeesInputToPaise(loanAmount);
      if (editingLoanId !== null) {
        const updated = await updateLoan(editingLoanId, {
          person: loanPerson,
          direction: loanDir,
          amountPaise,
        });
        if (updated) {
          void triggerLightHaptic();
          setEditingLoanId(null);
          setLoanPerson('');
          setLoanAmount('');
          setLoanModalOpen(false);
          setStatusMsg('Entry updated');
        } else {
          setFormError(useMoneyStore.getState().error ?? 'Could not update entry.');
        }
        return;
      }
      const wsId = selectedWorkspaceId ?? activeWorkspaces[0]?.id;
      if (!wsId) {
        setFormError('Create a workspace first.');
        return;
      }
      const created = await addLoan({
        workspaceId: wsId,
        person: loanPerson,
        direction: loanDir,
        amountPaise,
        givenOn: formatLocalDateKey(),
      });
      if (created) {
        void triggerLightHaptic();
        setLoanPerson('');
        setLoanAmount('');
        setLoanModalOpen(false);
        setStatusMsg('Entry saved');
      } else {
        setFormError(useMoneyStore.getState().error ?? 'Could not save entry.');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Check person name and amount.');
    }
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: colors.bg, color: colors.ink, borderColor: colors.line },
  ];

  return (
    <ScreenContainer bottomInsetSpace={48}>
      <AppHeader
        subtitle={month}
        title={t('mod_money_title')}
        backLabel={t('common_back')}
        rightSlot={
          <>
            <Pressable
              onPress={() => setWsModalOpen(true)}
              style={[styles.iconPill, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <FolderPlus size={15} color={colors.accent} />
            </Pressable>
            <Pressable
              onPress={handleOpenAddTx}
              style={[styles.addPill, { backgroundColor: colors.accent }]}
            >
              <Plus size={16} color={colors.onAccent} />
              <Text style={[styles.addPillText, { color: colors.onAccent }]}>
                {t('common_add')}
              </Text>
            </Pressable>
          </>
        }
      />

      <View style={styles.titleRow}>
        <View
          style={[styles.monthPicker, { backgroundColor: colors.card, borderColor: colors.line }]}
        >
          <Pressable
            onPress={() => setMonth((m) => shiftMonthYYYYMM(m, -1))}
            style={styles.monthBtn}
          >
            <ChevronLeft size={16} color={colors.ink} />
          </Pressable>
          <Text style={[styles.monthText, { color: colors.ink }]}>{month}</Text>
          <Pressable
            onPress={() => setMonth((m) => shiftMonthYYYYMM(m, 1))}
            style={styles.monthBtn}
          >
            <ChevronRight size={16} color={colors.ink} />
          </Pressable>
        </View>
      </View>

      <WorkspaceSwitcher />

      <InlineBanner tone="error" message={error} onDismiss={clearError} />
      <InlineBanner tone="success" message={statusMsg} onDismiss={() => setStatusMsg(null)} />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsStrip}
      >
        {(
          [
            ['overview', 'Overview'],
            ['tx', 'Transactions'],
            ['budgets', 'Budgets & Bills'],
            ['loans', 'Udhaar'],
            ['reports', 'Reports'],
          ] as [MoneyTab, string][]
        ).map(([id, label]) => {
          const active = tab === id;
          return (
            <Pressable
              key={id}
              onPress={() => {
                void triggerSelectionHaptic();
                setTab(id);
              }}
              style={[
                styles.tabChip,
                {
                  backgroundColor: active ? colors.accent : colors.card,
                  borderColor: active ? colors.accent : colors.line,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? colors.onAccent : colors.ink,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {tab === 'overview' ? (
        <>
          <LinearGradient
            colors={[colors.accentGradientStart, colors.accentGradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <Text style={[styles.heroLabel, { color: colors.onAccent }]}>
              {selectedWorkspaceId === null ? 'Total Accounts Closing' : 'Workspace Net (Month)'}
            </Text>
            <Text style={[styles.heroValue, { color: colors.onAccent }]}>
              {selectedWorkspaceId === null
                ? formatPaiseToInr(totalAccountsClosingPaise)
                : formatPaiseToInr(workspaceSummary.netPaise, { showSign: true })}
            </Text>
            <View style={styles.heroSplit}>
              <Text style={[styles.heroSub, { color: colors.onAccent }]}>
                Aaya: {formatPaiseToInr(workspaceSummary.incomePaise)}
              </Text>
              <Text style={[styles.heroSub, { color: colors.onAccent }]}>
                Gaya: {formatPaiseToInr(workspaceSummary.expensePaise)}
              </Text>
            </View>
          </LinearGradient>

          {workspaceSummary.pendingReimbursementPaise > 0 ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.sun }]}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: colors.ink }]}>
                    Pending Reimbursements
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.sun }]}>
                    {formatPaiseToInr(workspaceSummary.pendingReimbursementPaise)} company se milna
                    baaki
                  </Text>
                </View>
                <RefreshCw size={18} color={colors.sun} />
              </View>

              {pendingReimbursements.slice(0, 5).map((tx) => (
                <View key={tx.id} style={[styles.subRow, { borderTopColor: colors.line }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.ink, fontWeight: '600' }}>
                      {tx.note || 'Office expense'} · {formatPaiseToInr(tx.amountPaise)}
                    </Text>
                    <Text style={{ color: colors.mute, fontSize: 12 }}>
                      {workspaceNameById.get(tx.workspaceId)} · {tx.date}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => void toggleReimbursed(tx.id)}
                    style={[styles.smallBtn, { backgroundColor: colors.accentTint }]}
                  >
                    <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 12 }}>
                      Mil gaya
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.sectionHeadRow}>
            <Text style={[styles.sectionTitle, { color: colors.mute }]}>
              Accounts (Closing = Opening + In - Out)
            </Text>
            <Pressable
              onPress={() => {
                setFormError(null);
                setAccModalOpen(true);
              }}
              hitSlop={8}
            >
              <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 13 }}>
                + Account
              </Text>
            </Pressable>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            {accountSummaries.map((sum, idx) => (
              <View
                key={sum.accountId}
                style={[
                  styles.accRow,
                  idx > 0
                    ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line }
                    : null,
                ]}
              >
                <Wallet size={17} color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: colors.ink }]}>{sum.accountName}</Text>
                  <Text style={[styles.rowSub, { color: colors.mute }]}>
                    Open {formatPaiseToInr(sum.openingPaise)} · In{' '}
                    {formatPaiseToInr(sum.incomePaise + sum.transfersInPaise)}
                  </Text>
                </View>
                <Text style={[styles.accBal, { color: colors.ink }]}>
                  {formatPaiseToInr(sum.closingPaise)}
                </Text>
                {activeAccounts.length > 1 ? (
                  <Pressable
                    onPress={() =>
                      setDeleteTarget({
                        kind: 'account',
                        id: sum.accountId,
                        label: sum.accountName,
                      })
                    }
                    hitSlop={6}
                  >
                    <Archive size={15} color={colors.mute} />
                  </Pressable>
                ) : null}
              </View>
            ))}
          </View>
        </>
      ) : null}

      {tab === 'tx' ? (
        <>
          <View style={styles.sectionHeadRow}>
            <Text style={[styles.sectionTitle, { color: colors.mute }]}>
              {monthTransactions.length} Entries ({month})
            </Text>
            <Pressable onPress={() => void handleExportCsv()} style={styles.csvBtn}>
              <FileSpreadsheet size={15} color={colors.accent} />
              <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 13 }}>CSV</Text>
            </Pressable>
          </View>

          {monthTransactions.length === 0 ? (
            <View
              style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <Text style={{ color: colors.mute }}>Is mahine koi transaction nahi hai.</Text>
            </View>
          ) : (
            monthTransactions.map((tx) => {
              const isInc = tx.kind === 'income';
              const isTr = tx.kind === 'transfer';
              return (
                <View
                  key={tx.id}
                  style={[
                    styles.txCard,
                    { backgroundColor: colors.card, borderColor: colors.line },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: colors.ink }]}>
                      {tx.note || (tx.categoryId ? categoryNameById.get(tx.categoryId) : tx.kind)}
                    </Text>
                    <Text style={[styles.rowSub, { color: colors.mute }]}>
                      {tx.date} · {workspaceNameById.get(tx.workspaceId)} ·{' '}
                      {accountNameById.get(tx.accountId)}
                      {tx.reimbursable
                        ? tx.reimbursedAt
                          ? ' · Reimbursed'
                          : ' · Reimbursable'
                        : ''}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontWeight: '700',
                      color: isTr ? colors.mute : isInc ? colors.ok : colors.ink,
                    }}
                  >
                    {isTr ? '⇄ ' : isInc ? '+' : '-'}
                    {formatPaiseToInr(tx.amountPaise)}
                  </Text>
                  <Pressable
                    onPress={() => {
                      setEditingTxId(tx.id);
                      setTxKind(tx.kind);
                      setTxAmount((tx.amountPaise / 100).toString());
                      setTxDate(tx.date);
                      setTxNote(tx.note ?? '');
                      setTxReimbursable(tx.reimbursable);
                      setTxModalOpen(true);
                    }}
                    style={styles.delBtn}
                  >
                    <Pencil size={14} color={colors.mute} />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      setDeleteTarget({
                        kind: 'tx',
                        id: tx.id,
                        label: tx.note || formatPaiseToInr(tx.amountPaise),
                      })
                    }
                    style={styles.delBtn}
                  >
                    <Trash2 size={15} color={colors.bad} />
                  </Pressable>
                </View>
              );
            })
          )}
        </>
      ) : null}

      {tab === 'budgets' ? (
        <>
          <View style={styles.sectionHeadRow}>
            <Text style={[styles.sectionTitle, { color: colors.mute }]}>Monthly Budgets</Text>
            <Pressable
              onPress={() => {
                setFormError(null);
                setBudgetModalOpen(true);
              }}
              hitSlop={8}
            >
              <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 13 }}>
                + Budget
              </Text>
            </Pressable>
          </View>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            {scopedBudgets.length === 0 ? (
              <Text style={{ color: colors.mute }}>Abhi koi category budget set nahi hai.</Text>
            ) : (
              scopedBudgets.map((b) => {
                const prog = computeBudgetProgress(b, transactions);
                const pct = Math.min(100, Math.round(prog.ratio * 100));
                return (
                  <View key={b.id} style={styles.budItem}>
                    <View style={styles.rowBetween}>
                      <Text style={{ color: colors.ink, fontWeight: '600' }}>
                        {categoryNameById.get(b.categoryId) ?? 'Category'}
                      </Text>
                      <Text
                        style={{ color: prog.overBudget ? colors.bad : colors.mute, fontSize: 13 }}
                      >
                        {formatPaiseToInr(prog.spentPaise)} / {formatPaiseToInr(prog.limitPaise)}
                      </Text>
                      <Pressable
                        onPress={() =>
                          setDeleteTarget({
                            kind: 'budget',
                            id: b.id,
                            label: categoryNameById.get(b.categoryId) ?? 'Budget',
                          })
                        }
                        hitSlop={8}
                      >
                        <Trash2 size={14} color={colors.bad} />
                      </Pressable>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: colors.bg }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${pct}%`,
                            backgroundColor: prog.overBudget ? colors.bad : colors.accent,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })
            )}
          </View>

          <View style={styles.sectionHeadRow}>
            <Text style={[styles.sectionTitle, { color: colors.mute }]}>Recurring Bills</Text>
            <Pressable
              onPress={() => {
                setFormError(null);
                setEditingBillId(null);
                setBillModalOpen(true);
              }}
              hitSlop={8}
            >
              <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 13 }}>+ Bill</Text>
            </Pressable>
          </View>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            {scopedBills.length === 0 ? (
              <Text style={{ color: colors.mute }}>Koi monthly bill add nahi hai.</Text>
            ) : (
              scopedBills.map((bill) => {
                const paid = bill.lastPaidMonth === month;
                return (
                  <View key={bill.id} style={[styles.subRow, { borderTopColor: colors.line }]}>
                    <Receipt size={16} color={paid ? colors.ok : colors.sun} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.ink, fontWeight: '600' }}>{bill.name}</Text>
                      <Text style={{ color: colors.mute, fontSize: 12 }}>
                        {formatPaiseToInr(bill.amountPaise)} · Every month day {bill.dueDay}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => void toggleBillPaid(bill.id, month)}
                      style={[
                        styles.smallBtn,
                        { backgroundColor: paid ? colors.ok : colors.accentTint },
                      ]}
                    >
                      <Text
                        style={{
                          color: paid ? colors.onAccent : colors.accent,
                          fontWeight: '700',
                          fontSize: 12,
                        }}
                      >
                        {paid ? 'Paid' : 'Mark Paid'}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setEditingBillId(bill.id);
                        setBillName(bill.name);
                        setBillAmount((bill.amountPaise / 100).toString());
                        setBillDueDay(String(bill.dueDay));
                        setBillModalOpen(true);
                      }}
                      style={styles.delBtn}
                    >
                      <Pencil size={14} color={colors.mute} />
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        setDeleteTarget({ kind: 'bill', id: bill.id, label: bill.name })
                      }
                      style={styles.delBtn}
                    >
                      <Trash2 size={15} color={colors.bad} />
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>
        </>
      ) : null}

      {tab === 'loans' ? (
        <>
          <View style={styles.sectionHeadRow}>
            <Text style={[styles.sectionTitle, { color: colors.mute }]}>Udhaar Ledger</Text>
            <Pressable
              onPress={() => {
                setFormError(null);
                setEditingLoanId(null);
                setLoanModalOpen(true);
              }}
              hitSlop={8}
            >
              <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 13 }}>
                + Udhaar
              </Text>
            </Pressable>
          </View>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            {scopedLoans.length === 0 ? (
              <Text style={{ color: colors.mute }}>Koi udhaar entry nahi hai.</Text>
            ) : (
              scopedLoans.map((l) => (
                <View key={l.id} style={[styles.subRow, { borderTopColor: colors.line }]}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: l.settledOn ? colors.mute : colors.ink,
                        fontWeight: '600',
                        textDecorationLine: l.settledOn ? 'line-through' : 'none',
                      }}
                    >
                      {l.person} · {formatPaiseToInr(l.amountPaise)}
                    </Text>
                    <Text style={{ color: colors.mute, fontSize: 12 }}>
                      {l.direction === 'given' ? 'Aapne diya' : 'Aapne liya'} · {l.givenOn}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => void toggleLoanSettled(l.id)}
                    style={[
                      styles.smallBtn,
                      { backgroundColor: l.settledOn ? colors.ok : colors.accentTint },
                    ]}
                  >
                    <Text
                      style={{
                        color: l.settledOn ? colors.onAccent : colors.accent,
                        fontWeight: '700',
                        fontSize: 12,
                      }}
                    >
                      {l.settledOn ? 'Settled' : 'Settle'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setEditingLoanId(l.id);
                      setLoanPerson(l.person);
                      setLoanDir(l.direction);
                      setLoanAmount((l.amountPaise / 100).toString());
                      setLoanModalOpen(true);
                    }}
                    style={styles.delBtn}
                  >
                    <Pencil size={14} color={colors.mute} />
                  </Pressable>
                  <Pressable
                    onPress={() => setDeleteTarget({ kind: 'loan', id: l.id, label: l.person })}
                    style={styles.delBtn}
                  >
                    <Trash2 size={15} color={colors.bad} />
                  </Pressable>
                </View>
              ))
            )}
          </View>
        </>
      ) : null}

      {tab === 'reports' ? (
        <>
          <Text style={[styles.sectionTitle, { color: colors.mute }]}>Top 5 Kharche ({month})</Text>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            {topExpenses.length === 0 ? (
              <Text style={{ color: colors.mute }}>Is mahine koi expense nahi hai.</Text>
            ) : (
              topExpenses.map((e) => (
                <View key={e.id} style={[styles.subRow, { borderTopColor: colors.line }]}>
                  <Text style={{ color: colors.ink, flex: 1, fontWeight: '600' }}>
                    {e.note || (e.categoryId ? categoryNameById.get(e.categoryId) : 'Expense')}
                  </Text>
                  <Text style={{ color: colors.bad, fontWeight: '700' }}>
                    {formatPaiseToInr(e.amountPaise)}
                  </Text>
                </View>
              ))
            )}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.mute }]}>Category Breakdown</Text>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            {categoryBreakdown.length === 0 ? (
              <Text style={{ color: colors.mute }}>No category spend data.</Text>
            ) : (
              categoryBreakdown.map((item, idx) => (
                <View
                  key={String(item.categoryId ?? idx)}
                  style={[styles.subRow, { borderTopColor: colors.line }]}
                >
                  <Text style={{ color: colors.ink, flex: 1 }}>
                    {item.categoryId
                      ? (categoryNameById.get(item.categoryId) ?? 'Category')
                      : 'Uncategorized'}
                  </Text>
                  <Text style={{ color: colors.ink, fontWeight: '700' }}>
                    {formatPaiseToInr(item.spentPaise)}
                  </Text>
                </View>
              ))
            )}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.mute }]}>12-Month Year Bars</Text>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <View style={styles.yearBarsRow}>
              {yearBars.map((bar) => {
                const expH = Math.max(4, Math.round((bar.expensePaise / maxYearVal) * 76));
                const incH = Math.max(4, Math.round((bar.incomePaise / maxYearVal) * 76));
                return (
                  <View key={bar.month} style={styles.yearBarCol}>
                    <View style={styles.yearPair}>
                      <View
                        style={[styles.barMini, { height: incH, backgroundColor: colors.ok }]}
                      />
                      <View
                        style={[styles.barMini, { height: expH, backgroundColor: colors.bad }]}
                      />
                    </View>
                    <Text style={{ fontSize: 10, color: colors.mute }}>{bar.month.slice(5)}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </>
      ) : null}

      <FormSheet
        visible={txModalOpen}
        title={editingTxId !== null ? 'Edit Entry' : 'New Entry'}
        onClose={() => {
          setFormError(null);
          setEditingTxId(null);
          setTxModalOpen(false);
        }}
        errorText={formError}
        primaryLabel={t('common_save')}
        onPrimaryPress={() => void handleSaveTx()}
      >
        {editingTxId === null ? (
          <View style={styles.segRow}>
            {(['expense', 'income', 'transfer'] as TransactionKind[]).map((k) => {
              const active = txKind === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => setTxKind(k)}
                  style={[styles.segBtn, { backgroundColor: active ? colors.accent : colors.bg }]}
                >
                  <Text style={{ color: active ? colors.onAccent : colors.ink, fontWeight: '700' }}>
                    {k === 'expense' ? 'Expense' : k === 'income' ? 'Income' : 'Transfer'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <TextInput
          value={txAmount}
          onChangeText={setTxAmount}
          keyboardType="decimal-pad"
          placeholder="Amount ₹ (e.g. 250 or 19.50)"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />

        {editingTxId === null ? (
          <>
            <Text style={[styles.fieldLbl, { color: colors.mute }]}>Workspace</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsH}
            >
              {activeWorkspaces.map((w) => {
                const active = effectiveTxWsId === w.id;
                return (
                  <Pressable
                    key={w.id}
                    onPress={() => setTxWsId(w.id)}
                    style={[styles.chipSm, { backgroundColor: active ? colors.accent : colors.bg }]}
                  >
                    <Text
                      style={{ color: active ? colors.onAccent : colors.ink, fontWeight: '600' }}
                    >
                      {w.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={[styles.fieldLbl, { color: colors.mute }]}>
              {txKind === 'transfer' ? 'From Account' : 'Account'}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsH}
            >
              {activeAccounts.map((a) => {
                const active = (txAccId ?? activeAccounts[0]?.id) === a.id;
                return (
                  <Pressable
                    key={a.id}
                    onPress={() => setTxAccId(a.id)}
                    style={[styles.chipSm, { backgroundColor: active ? colors.accent : colors.bg }]}
                  >
                    <Text
                      style={{ color: active ? colors.onAccent : colors.ink, fontWeight: '600' }}
                    >
                      {a.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {txKind === 'transfer' ? (
              <>
                <Text style={[styles.fieldLbl, { color: colors.mute }]}>To Account</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsH}
                >
                  {activeAccounts.map((a) => {
                    const active = txTransferAccId === a.id;
                    return (
                      <Pressable
                        key={a.id}
                        onPress={() => setTxTransferAccId(a.id)}
                        style={[
                          styles.chipSm,
                          { backgroundColor: active ? colors.accent : colors.bg },
                        ]}
                      >
                        <ArrowLeftRight size={12} color={active ? colors.onAccent : colors.mute} />
                        <Text
                          style={{
                            color: active ? colors.onAccent : colors.ink,
                            fontWeight: '600',
                          }}
                        >
                          {a.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </>
            ) : (
              <>
                <Text style={[styles.fieldLbl, { color: colors.mute }]}>Category</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsH}
                >
                  {txCategories.map((c) => {
                    const active = (txCatId ?? txCategories[0]?.id) === c.id;
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => setTxCatId(c.id)}
                        style={[
                          styles.chipSm,
                          { backgroundColor: active ? colors.accent : colors.bg },
                        ]}
                      >
                        <Text
                          style={{
                            color: active ? colors.onAccent : colors.ink,
                            fontWeight: '600',
                          }}
                        >
                          {c.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </>
            )}
          </>
        ) : null}

        <TextInput
          value={txDate}
          onChangeText={setTxDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={txNote}
          onChangeText={setTxNote}
          placeholder="Note (e.g. Fuel, Lunch)"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />

        {txKind === 'expense' ? (
          <Pressable onPress={() => setTxReimbursable((v) => !v)} style={styles.reimbRow}>
            <View
              style={[
                styles.chkBox,
                {
                  backgroundColor: txReimbursable ? colors.accent : colors.bg,
                  borderColor: txReimbursable ? colors.accent : colors.line,
                },
              ]}
            >
              {txReimbursable ? <Check size={14} color={colors.onAccent} /> : null}
            </View>
            <Text style={{ color: colors.ink, fontWeight: '600' }}>Reimbursable expense</Text>
          </Pressable>
        ) : null}
      </FormSheet>

      <FormSheet
        visible={accModalOpen}
        title="New Account"
        onClose={() => {
          setFormError(null);
          setAccModalOpen(false);
        }}
        errorText={formError}
        primaryLabel={t('common_add')}
        onPrimaryPress={() => void handleCreateAccount()}
      >
        <TextInput
          value={accName}
          onChangeText={setAccName}
          placeholder="Label only (e.g. Savings Bank)"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <View style={styles.segRow}>
          {(['cash', 'upi', 'bank', 'wallet'] as AccountType[]).map((accKind) => (
            <Pressable
              key={accKind}
              onPress={() => setAccType(accKind)}
              style={[
                styles.segBtn,
                { backgroundColor: accType === accKind ? colors.accent : colors.bg },
              ]}
            >
              <Text
                style={{
                  color: accType === accKind ? colors.onAccent : colors.ink,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                {accKind.toUpperCase()}
              </Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          value={accOpening}
          onChangeText={setAccOpening}
          keyboardType="decimal-pad"
          placeholder="Opening balance ₹"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
      </FormSheet>

      <FormSheet
        visible={wsModalOpen}
        title="New Workspace"
        onClose={() => {
          setFormError(null);
          setWsModalOpen(false);
        }}
        errorText={formError}
        primaryLabel="Create"
        onPrimaryPress={() => void handleCreateWorkspace()}
      >
        <TextInput
          value={wsName}
          onChangeText={setWsName}
          placeholder="Name (e.g. Freelance, Startup)"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <View style={styles.segRow}>
          {(['personal', 'office', 'startup', 'affiliate', 'group'] as WorkspaceKind[]).map((k) => (
            <Pressable
              key={k}
              onPress={() => setWsKind(k)}
              style={[styles.segBtn, { backgroundColor: wsKind === k ? colors.accent : colors.bg }]}
            >
              <Text
                style={{
                  color: wsKind === k ? colors.onAccent : colors.ink,
                  fontSize: 11,
                  fontWeight: '700',
                }}
              >
                {k}
              </Text>
            </Pressable>
          ))}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsH}
        >
          <Pressable
            onPress={() => setWsParentId(null)}
            style={[
              styles.chipSm,
              { backgroundColor: wsParentId === null ? colors.accent : colors.bg },
            ]}
          >
            <Text
              style={{
                color: wsParentId === null ? colors.onAccent : colors.ink,
                fontSize: 12,
              }}
            >
              Top-level
            </Text>
          </Pressable>
          {activeWorkspaces
            .filter((w) => w.kind === 'group')
            .map((g) => (
              <Pressable
                key={g.id}
                onPress={() => setWsParentId(g.id)}
                style={[
                  styles.chipSm,
                  { backgroundColor: wsParentId === g.id ? colors.accent : colors.bg },
                ]}
              >
                <Text
                  style={{
                    color: wsParentId === g.id ? colors.onAccent : colors.ink,
                    fontSize: 12,
                  }}
                >
                  Under {g.name}
                </Text>
              </Pressable>
            ))}
        </ScrollView>
      </FormSheet>

      <FormSheet
        visible={budgetModalOpen}
        title="Set Monthly Budget"
        onClose={() => {
          setFormError(null);
          setBudgetModalOpen(false);
        }}
        errorText={formError}
        primaryLabel={t('common_save')}
        onPrimaryPress={() => void handleSaveBudget()}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsH}
        >
          {categories
            .filter((c) => c.kind === 'expense')
            .map((c) => {
              const selectedBudCatId =
                budCatId ??
                categories.find(
                  (cat) =>
                    cat.workspaceId === (selectedWorkspaceId ?? activeWorkspaces[0]?.id) &&
                    cat.kind === 'expense'
                )?.id ??
                categories.find((cat) => cat.kind === 'expense')?.id;
              const active = selectedBudCatId === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setBudCatId(c.id)}
                  style={[styles.chipSm, { backgroundColor: active ? colors.accent : colors.bg }]}
                >
                  <Text
                    style={{
                      color: active ? colors.onAccent : colors.ink,
                      fontSize: 12,
                    }}
                  >
                    {c.name}
                  </Text>
                </Pressable>
              );
            })}
        </ScrollView>
        <TextInput
          value={budLimit}
          onChangeText={setBudLimit}
          keyboardType="decimal-pad"
          placeholder="Monthly limit ₹"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
      </FormSheet>

      <FormSheet
        visible={billModalOpen}
        title={editingBillId !== null ? 'Edit Bill' : 'New Monthly Bill'}
        onClose={() => {
          setFormError(null);
          setEditingBillId(null);
          setBillModalOpen(false);
        }}
        errorText={formError}
        primaryLabel={t('common_save')}
        onPrimaryPress={() => void handleSaveBill()}
      >
        <TextInput
          value={billName}
          onChangeText={setBillName}
          placeholder="Bill name (e.g. WiFi, Electricity)"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={billAmount}
          onChangeText={setBillAmount}
          keyboardType="decimal-pad"
          placeholder="Amount ₹"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={billDueDay}
          onChangeText={setBillDueDay}
          keyboardType="number-pad"
          placeholder="Due day (1-31)"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
      </FormSheet>

      <FormSheet
        visible={loanModalOpen}
        title={editingLoanId !== null ? 'Edit Entry' : 'New Loan / Udhaar'}
        onClose={() => {
          setFormError(null);
          setEditingLoanId(null);
          setLoanModalOpen(false);
        }}
        errorText={formError}
        primaryLabel={t('common_save')}
        onPrimaryPress={() => void handleSaveLoan()}
      >
        <View style={styles.segRow}>
          <Pressable
            onPress={() => setLoanDir('given')}
            style={[
              styles.segBtn,
              { backgroundColor: loanDir === 'given' ? colors.accent : colors.bg },
            ]}
          >
            <Text
              style={{
                color: loanDir === 'given' ? colors.onAccent : colors.ink,
                fontWeight: '700',
              }}
            >
              Given
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setLoanDir('taken')}
            style={[
              styles.segBtn,
              { backgroundColor: loanDir === 'taken' ? colors.accent : colors.bg },
            ]}
          >
            <Text
              style={{
                color: loanDir === 'taken' ? colors.onAccent : colors.ink,
                fontWeight: '700',
              }}
            >
              Taken
            </Text>
          </Pressable>
        </View>
        <TextInput
          value={loanPerson}
          onChangeText={setLoanPerson}
          placeholder="Person name"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
        <TextInput
          value={loanAmount}
          onChangeText={setLoanAmount}
          keyboardType="decimal-pad"
          placeholder="Amount ₹"
          placeholderTextColor={colors.mute}
          style={inputStyle}
        />
      </FormSheet>

      <ConfirmSheet
        visible={deleteTarget !== null}
        title={deleteTarget?.kind === 'account' ? 'Archive Account' : t('common_delete_title')}
        message={
          deleteTarget?.kind === 'account'
            ? `Archive "${deleteTarget.label}"? Existing transactions remain intact.`
            : deleteTarget
              ? `Remove "${deleteTarget.label}" permanently?`
              : t('common_delete_body')
        }
        confirmLabel={deleteTarget?.kind === 'account' ? 'Archive' : t('common_delete')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          const tgt = deleteTarget;
          setDeleteTarget(null);
          if (!tgt) return;
          if (tgt.kind === 'tx') void deleteTransaction(tgt.id);
          if (tgt.kind === 'bill') void deleteBill(tgt.id);
          if (tgt.kind === 'loan') void deleteLoan(tgt.id);
          if (tgt.kind === 'budget') void deleteBudget(tgt.id);
          if (tgt.kind === 'account') void archiveAccount(tgt.id);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  backRow: {
    minHeight: spacing.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  backText: {
    ...typography.bodyStrong,
  },
  topBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  iconPill: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconPillText: {
    ...typography.caption,
    fontWeight: '700',
  },
  addPill: {
    minHeight: 38,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  addPillText: {
    ...typography.caption,
    fontWeight: '700',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.largeTitle,
  },
  monthPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.xs,
    height: 36,
  },
  monthBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthText: {
    ...typography.caption,
    fontWeight: '700',
    paddingHorizontal: spacing.xs,
  },
  banner: {
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  tabsStrip: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  tabChip: {
    minHeight: 38,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: radius.card,
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  heroLabel: {
    ...typography.caption,
    opacity: 0.9,
  },
  heroValue: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginVertical: spacing.xs,
  },
  heroSplit: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  heroSub: {
    ...typography.caption,
    fontWeight: '700',
  },
  sectionHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.section,
  },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowTitle: {
    ...typography.bodyStrong,
  },
  rowSub: {
    ...typography.caption,
    marginTop: 2,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  accRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  accBal: {
    ...typography.bodyStrong,
  },
  smallBtn: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  csvBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  emptyCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
  },
  txCard: {
    borderRadius: radius.row,
    borderWidth: 1,
    padding: spacing.md + 2,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  delBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  budItem: {
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  barTrack: {
    height: 8,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  yearBarsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 100,
    paddingTop: spacing.md,
  },
  yearBarCol: {
    alignItems: 'center',
    gap: 4,
  },
  yearPair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  barMini: {
    width: 5,
    borderRadius: 3,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdropCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  centerCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radius.cardLg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  modalSheet: {
    maxHeight: '90%',
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    padding: spacing.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    ...typography.title2,
  },
  modalBody: {
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  segRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  segBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  fieldLbl: {
    ...typography.caption,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  chipsH: {
    gap: spacing.sm,
    paddingVertical: 4,
  },
  chipSm: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  input: {
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    ...typography.body,
    fontSize: 15,
  },
  reimbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  chkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveWrap: {
    marginTop: spacing.sm,
    borderRadius: radius.row,
    overflow: 'hidden',
  },
  saveBtn: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalRowBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  cancelLink: {
    minHeight: spacing.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
});
