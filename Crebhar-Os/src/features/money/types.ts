export type AccountType = 'cash' | 'upi' | 'bank' | 'wallet';

export type TransactionKind = 'income' | 'expense' | 'transfer';

export type LoanDirection = 'given' | 'taken';

export interface MoneyAccount {
  id: number;
  name: string;
  type: AccountType;
  openingPaise: number;
  openingDate: string;
  archived: boolean;
  createdAt: string;
}

export interface MoneyTransaction {
  id: number;
  workspaceId: number;
  accountId: number;
  kind: TransactionKind;
  amountPaise: number;
  categoryId: number | null;
  date: string; // YYYY-MM-DD
  note: string | null;
  reimbursable: boolean;
  reimbursedAt: string | null;
  transferAccountId: number | null;
  tripId: number | null;
  projectId: number | null;
  createdAt: string;
}

export interface MoneyBudget {
  id: number;
  workspaceId: number;
  categoryId: number;
  month: string; // YYYY-MM
  limitPaise: number;
}

export interface MoneyBill {
  id: number;
  workspaceId: number;
  name: string;
  amountPaise: number;
  dueDay: number;
  repeatRule: string;
  alarmOn: boolean;
  lastPaidMonth: string | null;
  notifId: string | null;
}

export interface MoneyLoan {
  id: number;
  workspaceId: number;
  person: string;
  direction: LoanDirection;
  amountPaise: number;
  givenOn: string;
  dueOn: string | null;
  settledOn: string | null;
  note: string | null;
}

export interface AccountMonthSummary {
  accountId: number;
  accountName: string;
  month: string;
  openingPaise: number;
  incomePaise: number;
  expensePaise: number;
  transfersInPaise: number;
  transfersOutPaise: number;
  closingPaise: number;
}

export interface WorkspaceMonthSummary {
  incomePaise: number;
  expensePaise: number;
  netPaise: number;
  pendingReimbursementPaise: number;
}

export interface CategorySpendItem {
  categoryId: number | null;
  spentPaise: number;
}

export interface CreateAccountInput {
  name: string;
  type: AccountType;
  openingPaise: number;
  openingDate: string;
}

export interface CreateTransactionInput {
  workspaceId: number;
  accountId: number;
  kind: TransactionKind;
  amountPaise: number;
  categoryId?: number | null;
  date: string;
  note?: string | null;
  reimbursable?: boolean;
  transferAccountId?: number | null;
  tripId?: number | null;
  projectId?: number | null;
}

export interface CreateBudgetInput {
  workspaceId: number;
  categoryId: number;
  month: string;
  limitPaise: number;
}

export interface CreateBillInput {
  workspaceId: number;
  name: string;
  amountPaise: number;
  dueDay: number;
  alarmOn: boolean;
}

export interface CreateLoanInput {
  workspaceId: number;
  person: string;
  direction: LoanDirection;
  amountPaise: number;
  givenOn: string;
  dueOn?: string | null;
  note?: string | null;
}
