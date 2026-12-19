import { asc, desc, eq } from 'drizzle-orm';

import {
  accounts,
  bills,
  budgets,
  getDb,
  loans,
  transactions,
  type AccountRowRecord,
  type BillRowRecord,
  type BudgetRowRecord,
  type CrebharDatabase,
  type LoanRowRecord,
  type TransactionRowRecord,
} from '@/core/db';
import { isForbiddenSecretKey } from '@/core/security';
import { formatLocalDateKey } from '@/core/utils/date';

import { assertValidTransactionInput } from './ledger';
import type {
  AccountType,
  CreateAccountInput,
  CreateBillInput,
  CreateBudgetInput,
  CreateLoanInput,
  CreateTransactionInput,
  LoanDirection,
  MoneyAccount,
  MoneyBill,
  MoneyBudget,
  MoneyLoan,
  MoneyTransaction,
  TransactionKind,
} from './types';

function toAccountType(raw: string): AccountType {
  if (raw === 'cash' || raw === 'upi' || raw === 'wallet') return raw;
  return 'bank';
}

function toTxKind(raw: string): TransactionKind {
  if (raw === 'income' || raw === 'transfer') return raw;
  return 'expense';
}

function toLoanDirection(raw: string): LoanDirection {
  return raw === 'taken' ? 'taken' : 'given';
}

function mapAccount(row: AccountRowRecord): MoneyAccount {
  return {
    id: row.id,
    name: row.name,
    type: toAccountType(row.type),
    openingPaise: row.openingPaise,
    openingDate: row.openingDate,
    archived: Boolean(row.archived),
    createdAt: row.createdAt,
  };
}

function mapTransaction(row: TransactionRowRecord): MoneyTransaction {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    accountId: row.accountId,
    kind: toTxKind(row.kind),
    amountPaise: row.amountPaise,
    categoryId: row.categoryId ?? null,
    date: row.date,
    note: row.note ?? null,
    reimbursable: Boolean(row.reimbursable),
    reimbursedAt: row.reimbursedAt ?? null,
    transferAccountId: row.transferAccountId ?? null,
    tripId: row.tripId ?? null,
    projectId: row.projectId ?? null,
    createdAt: row.createdAt,
  };
}

function mapBudget(row: BudgetRowRecord): MoneyBudget {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    categoryId: row.categoryId,
    month: row.month,
    limitPaise: row.limitPaise,
  };
}

function mapBill(row: BillRowRecord): MoneyBill {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    amountPaise: row.amountPaise,
    dueDay: row.dueDay,
    repeatRule: row.repeatRule,
    alarmOn: Boolean(row.alarmOn),
    lastPaidMonth: row.lastPaidMonth ?? null,
    notifId: row.notifId ?? null,
  };
}

function mapLoan(row: LoanRowRecord): MoneyLoan {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    person: row.person,
    direction: toLoanDirection(row.direction),
    amountPaise: row.amountPaise,
    givenOn: row.givenOn,
    dueOn: row.dueOn ?? null,
    settledOn: row.settledOn ?? null,
    note: row.note ?? null,
  };
}

export async function seedDefaultAccountsIfEmpty(
  database?: CrebharDatabase
): Promise<MoneyAccount[]> {
  const db = database ?? (await getDb());
  const existing = await db.select().from(accounts).orderBy(asc(accounts.id));
  if (existing.length > 0) {
    return existing.map(mapAccount);
  }

  const todayKey = formatLocalDateKey();
  const nowIso = new Date().toISOString();
  const defaults: { name: string; type: AccountType }[] = [
    { name: 'Cash', type: 'cash' },
    { name: 'UPI Wallet', type: 'upi' },
    { name: 'Primary Bank', type: 'bank' },
  ];

  for (const acc of defaults) {
    await db.insert(accounts).values({
      name: acc.name,
      type: acc.type,
      openingPaise: 0,
      openingDate: todayKey,
      archived: false,
      createdAt: nowIso,
    });
  }

  const seeded = await db.select().from(accounts).orderBy(asc(accounts.id));
  return seeded.map(mapAccount);
}

export async function createAccountRecord(
  input: CreateAccountInput,
  database?: CrebharDatabase
): Promise<MoneyAccount> {
  const cleanName = input.name.trim();
  if (!cleanName) throw new Error('Account naam likho');
  if (isForbiddenSecretKey(cleanName)) {
    throw new Error('Security rule: PIN, CVV, OTP ya bank login save nahi kar sakte');
  }
  if (!Number.isSafeInteger(input.openingPaise)) {
    throw new Error('Opening balance integer paise me hona chahiye');
  }

  const db = database ?? (await getDb());
  const inserted = await db
    .insert(accounts)
    .values({
      name: cleanName,
      type: input.type,
      openingPaise: input.openingPaise,
      openingDate: input.openingDate,
      archived: false,
      createdAt: new Date().toISOString(),
    })
    .returning();

  if (!inserted[0]) throw new Error('Account save nahi hua');
  return mapAccount(inserted[0]);
}

export async function updateAccountRecord(
  accountId: number,
  patch: { name?: string; type?: AccountType; openingPaise?: number; archived?: boolean },
  database?: CrebharDatabase
): Promise<MoneyAccount | null> {
  const db = database ?? (await getDb());
  if (patch.name !== undefined) {
    const cleanName = patch.name.trim();
    if (!cleanName) throw new Error('Account name is required');
    if (isForbiddenSecretKey(cleanName)) {
      throw new Error('Security rule: PIN, CVV, OTP or bank login cannot be saved');
    }
  }
  const updated = await db
    .update(accounts)
    .set({
      ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
      ...(patch.type !== undefined ? { type: patch.type } : {}),
      ...(patch.openingPaise !== undefined ? { openingPaise: Math.trunc(patch.openingPaise) } : {}),
      ...(patch.archived !== undefined ? { archived: patch.archived } : {}),
    })
    .where(eq(accounts.id, accountId))
    .returning();
  return updated[0] ? mapAccount(updated[0]) : null;
}

export async function listTransactions(database?: CrebharDatabase): Promise<MoneyTransaction[]> {
  const db = database ?? (await getDb());
  const rows = await db
    .select()
    .from(transactions)
    .orderBy(desc(transactions.date), desc(transactions.id));
  return rows.map(mapTransaction);
}

export async function createTransactionRecord(
  input: CreateTransactionInput,
  database?: CrebharDatabase
): Promise<MoneyTransaction> {
  assertValidTransactionInput(input);
  const db = database ?? (await getDb());
  const inserted = await db
    .insert(transactions)
    .values({
      workspaceId: input.workspaceId,
      accountId: input.accountId,
      kind: input.kind,
      amountPaise: Math.trunc(input.amountPaise),
      categoryId: input.categoryId ?? null,
      date: input.date.trim(),
      note: input.note?.trim() ? input.note.trim() : null,
      reimbursable: input.kind === 'expense' ? Boolean(input.reimbursable) : false,
      reimbursedAt: null,
      transferAccountId: input.kind === 'transfer' ? (input.transferAccountId ?? null) : null,
      tripId: input.tripId ?? null,
      projectId: input.projectId ?? null,
      createdAt: new Date().toISOString(),
    })
    .returning();

  if (!inserted[0]) throw new Error('Transaction save nahi hua');
  return mapTransaction(inserted[0]);
}

export async function markTransactionReimbursedRecord(
  txId: number,
  reimbursedAt: string | null,
  database?: CrebharDatabase
): Promise<MoneyTransaction | null> {
  const db = database ?? (await getDb());
  const updated = await db
    .update(transactions)
    .set({ reimbursedAt })
    .where(eq(transactions.id, txId))
    .returning();
  return updated[0] ? mapTransaction(updated[0]) : null;
}

export async function updateTransactionRecord(
  txId: number,
  patch: {
    amountPaise?: number;
    note?: string | null;
    date?: string;
    reimbursable?: boolean;
  },
  database?: CrebharDatabase
): Promise<MoneyTransaction | null> {
  const db = database ?? (await getDb());
  if (
    patch.amountPaise !== undefined &&
    (!Number.isSafeInteger(patch.amountPaise) || patch.amountPaise <= 0)
  ) {
    throw new Error('Amount must be greater than zero');
  }
  const updated = await db
    .update(transactions)
    .set({
      ...(patch.amountPaise !== undefined ? { amountPaise: Math.trunc(patch.amountPaise) } : {}),
      ...(patch.note !== undefined ? { note: patch.note?.trim() || null } : {}),
      ...(patch.date !== undefined ? { date: patch.date.trim() } : {}),
      ...(patch.reimbursable !== undefined ? { reimbursable: patch.reimbursable } : {}),
    })
    .where(eq(transactions.id, txId))
    .returning();
  return updated[0] ? mapTransaction(updated[0]) : null;
}

export async function deleteTransactionRecord(
  txId: number,
  database?: CrebharDatabase
): Promise<void> {
  const db = database ?? (await getDb());
  await db.delete(transactions).where(eq(transactions.id, txId));
}

export async function listBudgets(database?: CrebharDatabase): Promise<MoneyBudget[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(budgets).orderBy(asc(budgets.id));
  return rows.map(mapBudget);
}

export async function upsertBudgetRecord(
  input: CreateBudgetInput,
  database?: CrebharDatabase
): Promise<MoneyBudget> {
  if (!Number.isSafeInteger(input.limitPaise) || input.limitPaise <= 0) {
    throw new Error('Budget limit integer paise (> 0) me hona chahiye');
  }
  const db = database ?? (await getDb());
  const existing = await db.select().from(budgets);
  const match = existing.find(
    (b) =>
      b.workspaceId === input.workspaceId &&
      b.categoryId === input.categoryId &&
      b.month === input.month
  );
  if (match) {
    const updated = await db
      .update(budgets)
      .set({ limitPaise: Math.trunc(input.limitPaise) })
      .where(eq(budgets.id, match.id))
      .returning();
    if (!updated[0]) throw new Error('Budget update fail');
    return mapBudget(updated[0]);
  }
  const inserted = await db
    .insert(budgets)
    .values({
      workspaceId: input.workspaceId,
      categoryId: input.categoryId,
      month: input.month,
      limitPaise: Math.trunc(input.limitPaise),
    })
    .returning();
  if (!inserted[0]) throw new Error('Budget save fail');
  return mapBudget(inserted[0]);
}

export async function deleteBudgetRecord(
  budgetId: number,
  database?: CrebharDatabase
): Promise<void> {
  const db = database ?? (await getDb());
  await db.delete(budgets).where(eq(budgets.id, budgetId));
}

export async function listBills(database?: CrebharDatabase): Promise<MoneyBill[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(bills).orderBy(asc(bills.dueDay), asc(bills.id));
  return rows.map(mapBill);
}

export async function createBillRecord(
  input: CreateBillInput,
  database?: CrebharDatabase
): Promise<MoneyBill> {
  const cleanName = input.name.trim();
  if (!cleanName) throw new Error('Bill ka naam likho');
  const db = database ?? (await getDb());
  const inserted = await db
    .insert(bills)
    .values({
      workspaceId: input.workspaceId,
      name: cleanName,
      amountPaise: Math.trunc(input.amountPaise),
      dueDay: Math.max(1, Math.min(31, Math.trunc(input.dueDay))),
      repeatRule: 'monthly',
      alarmOn: input.alarmOn,
      lastPaidMonth: null,
      notifId: null,
    })
    .returning();
  if (!inserted[0]) throw new Error('Bill save fail');
  return mapBill(inserted[0]);
}

export async function markBillPaidRecord(
  billId: number,
  monthYYYYMM: string | null,
  database?: CrebharDatabase
): Promise<MoneyBill | null> {
  const db = database ?? (await getDb());
  const updated = await db
    .update(bills)
    .set({ lastPaidMonth: monthYYYYMM })
    .where(eq(bills.id, billId))
    .returning();
  return updated[0] ? mapBill(updated[0]) : null;
}

export async function updateBillRecord(
  billId: number,
  patch: { name?: string; amountPaise?: number; dueDay?: number },
  database?: CrebharDatabase
): Promise<MoneyBill | null> {
  const db = database ?? (await getDb());
  const nextName = patch.name !== undefined ? patch.name.trim() : undefined;
  if (nextName !== undefined && !nextName) throw new Error('Bill name is required');
  const updated = await db
    .update(bills)
    .set({
      ...(nextName !== undefined ? { name: nextName } : {}),
      ...(patch.amountPaise !== undefined ? { amountPaise: Math.trunc(patch.amountPaise) } : {}),
      ...(patch.dueDay !== undefined
        ? { dueDay: Math.max(1, Math.min(31, Math.trunc(patch.dueDay))) }
        : {}),
    })
    .where(eq(bills.id, billId))
    .returning();
  return updated[0] ? mapBill(updated[0]) : null;
}

export async function deleteBillRecord(billId: number, database?: CrebharDatabase): Promise<void> {
  const db = database ?? (await getDb());
  await db.delete(bills).where(eq(bills.id, billId));
}

export async function listLoans(database?: CrebharDatabase): Promise<MoneyLoan[]> {
  const db = database ?? (await getDb());
  const rows = await db.select().from(loans).orderBy(desc(loans.id));
  return rows.map(mapLoan);
}

export async function createLoanRecord(
  input: CreateLoanInput,
  database?: CrebharDatabase
): Promise<MoneyLoan> {
  const cleanPerson = input.person.trim();
  if (!cleanPerson) throw new Error('Person ka naam likho');
  const db = database ?? (await getDb());
  const inserted = await db
    .insert(loans)
    .values({
      workspaceId: input.workspaceId,
      person: cleanPerson,
      direction: input.direction,
      amountPaise: Math.trunc(input.amountPaise),
      givenOn: input.givenOn,
      dueOn: input.dueOn ?? null,
      settledOn: null,
      note: input.note?.trim() || null,
    })
    .returning();
  if (!inserted[0]) throw new Error('Udhaar entry save fail');
  return mapLoan(inserted[0]);
}

export async function settleLoanRecord(
  loanId: number,
  settledOn: string | null,
  database?: CrebharDatabase
): Promise<MoneyLoan | null> {
  const db = database ?? (await getDb());
  const updated = await db.update(loans).set({ settledOn }).where(eq(loans.id, loanId)).returning();
  return updated[0] ? mapLoan(updated[0]) : null;
}

export async function updateLoanRecord(
  loanId: number,
  patch: { person?: string; amountPaise?: number; direction?: LoanDirection },
  database?: CrebharDatabase
): Promise<MoneyLoan | null> {
  const db = database ?? (await getDb());
  const nextPerson = patch.person !== undefined ? patch.person.trim() : undefined;
  if (nextPerson !== undefined && !nextPerson) throw new Error('Person name is required');
  const updated = await db
    .update(loans)
    .set({
      ...(nextPerson !== undefined ? { person: nextPerson } : {}),
      ...(patch.amountPaise !== undefined ? { amountPaise: Math.trunc(patch.amountPaise) } : {}),
      ...(patch.direction !== undefined ? { direction: patch.direction } : {}),
    })
    .where(eq(loans.id, loanId))
    .returning();
  return updated[0] ? mapLoan(updated[0]) : null;
}

export async function deleteLoanRecord(loanId: number, database?: CrebharDatabase): Promise<void> {
  const db = database ?? (await getDb());
  await db.delete(loans).where(eq(loans.id, loanId));
}
