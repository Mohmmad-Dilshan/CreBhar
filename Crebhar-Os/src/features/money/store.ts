import { create } from 'zustand';

import { formatLocalDateKey } from '@/core/utils/date';

import {
  createAccountRecord,
  createBillRecord,
  createLoanRecord,
  createTransactionRecord,
  deleteBillRecord,
  deleteLoanRecord,
  deleteTransactionRecord,
  listBills,
  listBudgets,
  listLoans,
  listTransactions,
  markBillPaidRecord,
  markTransactionReimbursedRecord,
  seedDefaultAccountsIfEmpty,
  settleLoanRecord,
  upsertBudgetRecord,
} from './repository';
import type {
  CreateAccountInput,
  CreateBillInput,
  CreateBudgetInput,
  CreateLoanInput,
  CreateTransactionInput,
  MoneyAccount,
  MoneyBill,
  MoneyBudget,
  MoneyLoan,
  MoneyTransaction,
} from './types';

interface MoneyState {
  accounts: MoneyAccount[];
  transactions: MoneyTransaction[];
  budgets: MoneyBudget[];
  bills: MoneyBill[];
  loans: MoneyLoan[];
  hydrated: boolean;
  loading: boolean;
  error: string | null;

  hydrate: () => Promise<void>;
  addAccount: (input: CreateAccountInput) => Promise<MoneyAccount | null>;
  addTransaction: (input: CreateTransactionInput) => Promise<MoneyTransaction | null>;
  toggleReimbursed: (txId: number) => Promise<void>;
  deleteTransaction: (txId: number) => Promise<void>;
  saveBudget: (input: CreateBudgetInput) => Promise<MoneyBudget | null>;
  addBill: (input: CreateBillInput) => Promise<MoneyBill | null>;
  toggleBillPaid: (billId: number, monthYYYYMM: string) => Promise<void>;
  deleteBill: (billId: number) => Promise<void>;
  addLoan: (input: CreateLoanInput) => Promise<MoneyLoan | null>;
  toggleLoanSettled: (loanId: number) => Promise<void>;
  deleteLoan: (loanId: number) => Promise<void>;
  clearError: () => void;
}

export const useMoneyStore = create<MoneyState>((set, get) => ({
  accounts: [],
  transactions: [],
  budgets: [],
  bills: [],
  loans: [],
  hydrated: false,
  loading: false,
  error: null,

  hydrate: async () => {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      const [accounts, transactions, budgets, bills, loans] = await Promise.all([
        seedDefaultAccountsIfEmpty(),
        listTransactions(),
        listBudgets(),
        listBills(),
        listLoans(),
      ]);
      set({ accounts, transactions, budgets, bills, loans, hydrated: true, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Money data load nahi ho paya';
      set({ loading: false, hydrated: true, error: message });
    }
  },

  addAccount: async (input) => {
    set({ error: null });
    try {
      const created = await createAccountRecord(input);
      set((state) => ({ accounts: [...state.accounts, created] }));
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Account add fail';
      set({ error: message });
      return null;
    }
  },

  addTransaction: async (input) => {
    set({ error: null });
    try {
      const created = await createTransactionRecord(input);
      set((state) => ({
        transactions: [created, ...state.transactions].sort(
          (a, b) => b.date.localeCompare(a.date) || b.id - a.id
        ),
      }));
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Transaction save fail';
      set({ error: message });
      return null;
    }
  },

  toggleReimbursed: async (txId) => {
    const existing = get().transactions.find((t) => t.id === txId);
    if (!existing || !existing.reimbursable) return;
    const nextDate = existing.reimbursedAt ? null : formatLocalDateKey();
    const updated = await markTransactionReimbursedRecord(txId, nextDate);
    if (updated) {
      set((state) => ({
        transactions: state.transactions.map((t) => (t.id === txId ? updated : t)),
      }));
    }
  },

  deleteTransaction: async (txId) => {
    await deleteTransactionRecord(txId);
    set((state) => ({
      transactions: state.transactions.filter((t) => t.id !== txId),
    }));
  },

  saveBudget: async (input) => {
    set({ error: null });
    try {
      const saved = await upsertBudgetRecord(input);
      set((state) => {
        const idx = state.budgets.findIndex((b) => b.id === saved.id);
        if (idx === -1) return { budgets: [...state.budgets, saved] };
        return { budgets: state.budgets.map((b) => (b.id === saved.id ? saved : b)) };
      });
      return saved;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Budget save fail';
      set({ error: message });
      return null;
    }
  },

  addBill: async (input) => {
    set({ error: null });
    try {
      const created = await createBillRecord(input);
      set((state) => ({ bills: [...state.bills, created] }));
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Bill save fail';
      set({ error: message });
      return null;
    }
  },

  toggleBillPaid: async (billId, monthYYYYMM) => {
    const existing = get().bills.find((b) => b.id === billId);
    if (!existing) return;
    const nextPaid = existing.lastPaidMonth === monthYYYYMM ? null : monthYYYYMM;
    const updated = await markBillPaidRecord(billId, nextPaid);
    if (updated) {
      set((state) => ({ bills: state.bills.map((b) => (b.id === billId ? updated : b)) }));
    }
  },

  deleteBill: async (billId) => {
    await deleteBillRecord(billId);
    set((state) => ({ bills: state.bills.filter((b) => b.id !== billId) }));
  },

  addLoan: async (input) => {
    set({ error: null });
    try {
      const created = await createLoanRecord(input);
      set((state) => ({ loans: [created, ...state.loans] }));
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Udhaar save fail';
      set({ error: message });
      return null;
    }
  },

  toggleLoanSettled: async (loanId) => {
    const existing = get().loans.find((l) => l.id === loanId);
    if (!existing) return;
    const nextSettled = existing.settledOn ? null : formatLocalDateKey();
    const updated = await settleLoanRecord(loanId, nextSettled);
    if (updated) {
      set((state) => ({ loans: state.loans.map((l) => (l.id === loanId ? updated : l)) }));
    }
  },

  deleteLoan: async (loanId) => {
    await deleteLoanRecord(loanId);
    set((state) => ({ loans: state.loans.filter((l) => l.id !== loanId) }));
  },

  clearError: () => set({ error: null }),
}));
