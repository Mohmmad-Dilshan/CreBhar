import { rowsToCsv } from '@/core/backup/csvExport';
import { isForbiddenSecretKey } from '@/core/security';
import { getMonthDateBounds } from '@/core/utils/currency';

import type {
  AccountMonthSummary,
  CategorySpendItem,
  CreateTransactionInput,
  MoneyAccount,
  MoneyBudget,
  MoneyTransaction,
  WorkspaceMonthSummary,
} from './types';

export function assertValidTransactionInput(input: CreateTransactionInput): void {
  if (!Number.isInteger(input.workspaceId) || input.workspaceId <= 0) {
    throw new Error('Transaction ke liye valid workspace_id zaroori hai');
  }
  if (!Number.isInteger(input.accountId) || input.accountId <= 0) {
    throw new Error('Transaction ke liye valid account zaroori hai');
  }
  if (!Number.isSafeInteger(input.amountPaise) || input.amountPaise <= 0) {
    throw new Error('Amount integer paise (> 0) me hona chahiye');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date.trim())) {
    throw new Error('Date YYYY-MM-DD format me honi chahiye');
  }
  if (input.note && isForbiddenSecretKey(input.note)) {
    throw new Error(
      'Security rule: PIN, OTP, CVV ya password transaction note me save nahi kar sakte'
    );
  }
  if (input.kind === 'transfer') {
    if (!input.transferAccountId || input.transferAccountId === input.accountId) {
      throw new Error('Transfer ke liye alag destination account chuno');
    }
  }
}

export function filterTransactionsByWorkspaces(
  allTransactions: readonly MoneyTransaction[],
  workspaceIds: readonly number[] | null
): MoneyTransaction[] {
  if (workspaceIds === null) return [...allTransactions];
  const allowed = new Set(workspaceIds);
  return allTransactions.filter((tx) => allowed.has(tx.workspaceId));
}

export function filterTransactionsByDateRange(
  list: readonly MoneyTransaction[],
  startDate: string,
  endDate: string
): MoneyTransaction[] {
  return list.filter((tx) => tx.date >= startDate && tx.date <= endDate);
}

/**
 * Computes deterministic integer-paise account balance for a given month:
 * - Opening(m) = account.openingPaise + net transactions strictly before month start (and >= openingDate)
 * - Closing(m) = Opening(m) + Income(m) - Expense(m) + TransfersIn(m) - TransfersOut(m)
 * Guarantees Closing(m) === Opening(m + 1).
 */
export function computeAccountMonthSummary(
  account: MoneyAccount,
  allTransactions: readonly MoneyTransaction[],
  monthYYYYMM: string
): AccountMonthSummary {
  const { start, end } = getMonthDateBounds(monthYYYYMM);

  let openingPaise = Math.trunc(account.openingPaise);
  let incomePaise = 0;
  let expensePaise = 0;
  let transfersInPaise = 0;
  let transfersOutPaise = 0;

  for (const tx of allTransactions) {
    if (tx.date < account.openingDate) continue;
    const amt = Math.trunc(tx.amountPaise);

    if (tx.date < start) {
      if (tx.kind === 'income' && tx.accountId === account.id) {
        openingPaise += amt;
      } else if (tx.kind === 'expense' && tx.accountId === account.id) {
        openingPaise -= amt;
      } else if (tx.kind === 'transfer') {
        if (tx.accountId === account.id) openingPaise -= amt;
        if (tx.transferAccountId === account.id) openingPaise += amt;
      }
      continue;
    }

    if (tx.date >= start && tx.date <= end) {
      if (tx.kind === 'income' && tx.accountId === account.id) {
        incomePaise += amt;
      } else if (tx.kind === 'expense' && tx.accountId === account.id) {
        expensePaise += amt;
      } else if (tx.kind === 'transfer') {
        if (tx.accountId === account.id) transfersOutPaise += amt;
        if (tx.transferAccountId === account.id) transfersInPaise += amt;
      }
    }
  }

  const closingPaise =
    openingPaise + incomePaise - expensePaise + transfersInPaise - transfersOutPaise;

  return {
    accountId: account.id,
    accountName: account.name,
    month: monthYYYYMM,
    openingPaise,
    incomePaise,
    expensePaise,
    transfersInPaise,
    transfersOutPaise,
    closingPaise,
  };
}

/**
 * Computes workspace-level Income, Expense, Net, and Pending Reimbursement for a month.
 * Transfers are strictly excluded from Income and Expense.
 */
export function computeWorkspaceMonthSummary(
  allTransactions: readonly MoneyTransaction[],
  workspaceIds: readonly number[] | null,
  monthYYYYMM: string
): WorkspaceMonthSummary {
  const { start, end } = getMonthDateBounds(monthYYYYMM);
  const scoped = filterTransactionsByWorkspaces(allTransactions, workspaceIds);

  let incomePaise = 0;
  let expensePaise = 0;
  let pendingReimbursementPaise = 0;

  for (const tx of scoped) {
    const amt = Math.trunc(tx.amountPaise);
    if (tx.kind === 'expense' && tx.reimbursable && tx.reimbursedAt === null) {
      pendingReimbursementPaise += amt;
    }

    if (tx.date < start || tx.date > end) continue;
    if (tx.kind === 'income') {
      incomePaise += amt;
    } else if (tx.kind === 'expense') {
      expensePaise += amt;
    }
  }

  return {
    incomePaise,
    expensePaise,
    netPaise: incomePaise - expensePaise,
    pendingReimbursementPaise,
  };
}

export function computeTopExpenses(
  allTransactions: readonly MoneyTransaction[],
  workspaceIds: readonly number[] | null,
  monthYYYYMM: string,
  limit = 5
): MoneyTransaction[] {
  const { start, end } = getMonthDateBounds(monthYYYYMM);
  return filterTransactionsByWorkspaces(allTransactions, workspaceIds)
    .filter((tx) => tx.kind === 'expense' && tx.date >= start && tx.date <= end)
    .sort((a, b) => b.amountPaise - a.amountPaise)
    .slice(0, limit);
}

export function computeCategoryBreakdown(
  allTransactions: readonly MoneyTransaction[],
  workspaceIds: readonly number[] | null,
  monthYYYYMM: string
): CategorySpendItem[] {
  const { start, end } = getMonthDateBounds(monthYYYYMM);
  const scoped = filterTransactionsByWorkspaces(allTransactions, workspaceIds);
  const totals = new Map<number | null, number>();

  for (const tx of scoped) {
    if (tx.kind !== 'expense' || tx.date < start || tx.date > end) continue;
    const prev = totals.get(tx.categoryId) ?? 0;
    totals.set(tx.categoryId, prev + Math.trunc(tx.amountPaise));
  }

  return Array.from(totals.entries())
    .map(([categoryId, spentPaise]) => ({ categoryId, spentPaise }))
    .sort((a, b) => b.spentPaise - a.spentPaise);
}

export function computeBudgetProgress(
  budget: MoneyBudget,
  allTransactions: readonly MoneyTransaction[]
): { spentPaise: number; limitPaise: number; ratio: number; overBudget: boolean } {
  const { start, end } = getMonthDateBounds(budget.month);
  let spentPaise = 0;

  for (const tx of allTransactions) {
    if (
      tx.kind === 'expense' &&
      tx.workspaceId === budget.workspaceId &&
      tx.categoryId === budget.categoryId &&
      tx.date >= start &&
      tx.date <= end
    ) {
      spentPaise += Math.trunc(tx.amountPaise);
    }
  }

  const limitPaise = Math.trunc(budget.limitPaise);
  const ratio = limitPaise > 0 ? spentPaise / limitPaise : 0;
  return {
    spentPaise,
    limitPaise,
    ratio,
    overBudget: spentPaise > limitPaise,
  };
}

export function computeYearMonthlyBars(
  allTransactions: readonly MoneyTransaction[],
  workspaceIds: readonly number[] | null,
  year: number
): { month: string; incomePaise: number; expensePaise: number }[] {
  const result: { month: string; incomePaise: number; expensePaise: number }[] = [];
  for (let m = 1; m <= 12; m += 1) {
    const monthStr = `${year}-${String(m).padStart(2, '0')}`;
    const summary = computeWorkspaceMonthSummary(allTransactions, workspaceIds, monthStr);
    result.push({
      month: monthStr,
      incomePaise: summary.incomePaise,
      expensePaise: summary.expensePaise,
    });
  }
  return result;
}

export function buildTransactionsCsv(params: {
  transactions: readonly MoneyTransaction[];
  workspaceNameById: ReadonlyMap<number, string>;
  accountNameById: ReadonlyMap<number, string>;
  categoryNameById: ReadonlyMap<number, string>;
}): string {
  const sorted = [...params.transactions].sort((a, b) => a.date.localeCompare(b.date));
  return rowsToCsv(
    [
      'id',
      'date',
      'workspace',
      'account',
      'kind',
      'amount_paise',
      'amount_inr',
      'category',
      'note',
      'reimbursable',
      'reimbursed_at',
    ],
    sorted.map((tx) => [
      tx.id,
      tx.date,
      params.workspaceNameById.get(tx.workspaceId) ?? String(tx.workspaceId),
      params.accountNameById.get(tx.accountId) ?? String(tx.accountId),
      tx.kind,
      tx.amountPaise,
      (tx.amountPaise / 100).toFixed(2),
      tx.categoryId ? (params.categoryNameById.get(tx.categoryId) ?? '') : '',
      tx.note ?? '',
      tx.reimbursable ? 'yes' : 'no',
      tx.reimbursedAt ?? '',
    ])
  );
}
