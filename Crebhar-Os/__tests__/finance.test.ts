import {
  formatPaiseToInr,
  getMonthDateBounds,
  rupeesInputToPaise,
  shiftMonthYYYYMM,
} from '@/core/utils/currency';
import {
  assertValidTransactionInput,
  buildTransactionsCsv,
  computeAccountMonthSummary,
  computeBudgetProgress,
  computeCategoryBreakdown,
  computeTopExpenses,
  computeWorkspaceMonthSummary,
  computeYearMonthlyBars,
  type MoneyAccount,
  type MoneyBudget,
  type MoneyTransaction,
} from '@/features/money';

function makeAccount(overrides: Partial<MoneyAccount> = {}): MoneyAccount {
  return {
    id: 1,
    name: 'Cash',
    type: 'cash',
    openingPaise: 100_000, // ₹1,000
    openingDate: '2026-01-01',
    archived: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeTx(overrides: Partial<MoneyTransaction> & { id: number }): MoneyTransaction {
  return {
    workspaceId: 1,
    accountId: 1,
    kind: 'expense',
    amountPaise: 10_000,
    categoryId: 10,
    date: '2026-04-05',
    note: null,
    reimbursable: false,
    reimbursedAt: null,
    transferAccountId: null,
    tripId: null,
    projectId: null,
    createdAt: '2026-04-05T10:00:00.000Z',
    ...overrides,
  };
}

describe('v0.7 integer-paise currency & ledger invariants', () => {
  test('rupeesInputToPaise avoids IEEE-754 float drift and validates input', () => {
    // 0.1 + 0.2 in JS float is 0.30000000000000004; integer paise stays 30
    expect(rupeesInputToPaise(0.1) + rupeesInputToPaise(0.2)).toBe(30);
    expect(rupeesInputToPaise('19.99')).toBe(1999);
    expect(rupeesInputToPaise('₹1,25,000.50')).toBe(12_500_050);
    expect(rupeesInputToPaise('500')).toBe(50_000);
    expect(() => rupeesInputToPaise('')).toThrow();
    expect(() => rupeesInputToPaise('0')).toThrow();
    expect(() => rupeesInputToPaise(-10)).toThrow();
    expect(() => rupeesInputToPaise('12.34.56')).toThrow();
  });

  test('formatPaiseToInr uses Indian comma grouping cleanly', () => {
    expect(formatPaiseToInr(0)).toBe('₹0');
    expect(formatPaiseToInr(10_000_000)).toBe('₹1,00,000');
    expect(formatPaiseToInr(-125_075)).toBe('-₹1,250.75');
    expect(formatPaiseToInr(50_000, { showSign: true })).toBe('+₹500');
  });

  test('assertValidTransactionInput enforces integer paise, secret hygiene, and transfer rules', () => {
    expect(() =>
      assertValidTransactionInput({
        workspaceId: 1,
        accountId: 1,
        kind: 'expense',
        amountPaise: 100.5,
        date: '2026-04-10',
      })
    ).toThrow(/integer paise/i);

    expect(() =>
      assertValidTransactionInput({
        workspaceId: 1,
        accountId: 1,
        kind: 'expense',
        amountPaise: 5000,
        date: '2026-04-10',
        note: 'ATM PIN 4455',
      })
    ).toThrow(/Security rule/i);

    expect(() =>
      assertValidTransactionInput({
        workspaceId: 1,
        accountId: 1,
        kind: 'transfer',
        amountPaise: 5000,
        date: '2026-04-10',
        transferAccountId: 1,
      })
    ).toThrow(/destination account/i);
  });

  test('closing(m) equals opening(m+1) across consecutive months', () => {
    const account = makeAccount({ id: 1, openingPaise: 250_000, openingDate: '2026-01-01' });
    const otherAccount = makeAccount({ id: 2, name: 'UPI', type: 'upi', openingPaise: 50_000 });
    const txs: MoneyTransaction[] = [
      makeTx({ id: 1, kind: 'income', amountPaise: 500_000, date: '2026-02-15', accountId: 1 }),
      makeTx({ id: 2, kind: 'expense', amountPaise: 45_025, date: '2026-03-01', accountId: 1 }),
      makeTx({
        id: 3,
        kind: 'transfer',
        amountPaise: 100_000,
        date: '2026-03-20',
        accountId: 1,
        transferAccountId: 2,
      }),
      makeTx({
        id: 4,
        kind: 'transfer',
        amountPaise: 25_000,
        date: '2026-04-02',
        accountId: 2,
        transferAccountId: 1,
      }),
      makeTx({ id: 5, kind: 'expense', amountPaise: 12_345, date: '2026-04-18', accountId: 1 }),
    ];

    const months = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05'];
    for (let i = 0; i < months.length - 1; i += 1) {
      const m = months[i]!;
      const next = shiftMonthYYYYMM(m, 1);
      const curAcc1 = computeAccountMonthSummary(account, txs, m);
      const nextAcc1 = computeAccountMonthSummary(account, txs, next);
      expect(curAcc1.closingPaise).toBe(nextAcc1.openingPaise);

      const curAcc2 = computeAccountMonthSummary(otherAccount, txs, m);
      const nextAcc2 = computeAccountMonthSummary(otherAccount, txs, next);
      expect(curAcc2.closingPaise).toBe(nextAcc2.openingPaise);
    }
  });

  test('transfers are strictly neutral to workspace income and expense totals', () => {
    const txs: MoneyTransaction[] = [
      makeTx({ id: 1, workspaceId: 1, kind: 'income', amountPaise: 300_000, date: '2026-04-01' }),
      makeTx({ id: 2, workspaceId: 1, kind: 'expense', amountPaise: 75_000, date: '2026-04-02' }),
      makeTx({
        id: 3,
        workspaceId: 1,
        kind: 'transfer',
        amountPaise: 120_000,
        date: '2026-04-03',
        accountId: 1,
        transferAccountId: 2,
      }),
    ];

    const summary = computeWorkspaceMonthSummary(txs, [1], '2026-04');
    expect(summary.incomePaise).toBe(300_000);
    expect(summary.expensePaise).toBe(75_000);
    expect(summary.netPaise).toBe(225_000);
  });

  test('reimbursable pending vs settled tracking works across workspaces', () => {
    const txs: MoneyTransaction[] = [
      makeTx({
        id: 1,
        workspaceId: 2,
        kind: 'expense',
        amountPaise: 50_000,
        date: '2026-03-28',
        reimbursable: true,
        reimbursedAt: null,
      }),
      makeTx({
        id: 2,
        workspaceId: 2,
        kind: 'expense',
        amountPaise: 25_000,
        date: '2026-04-02',
        reimbursable: true,
        reimbursedAt: '2026-04-10',
      }),
      makeTx({
        id: 3,
        workspaceId: 1,
        kind: 'expense',
        amountPaise: 99_900,
        date: '2026-04-03',
        reimbursable: true,
        reimbursedAt: null,
      }),
    ];

    const ws2Summary = computeWorkspaceMonthSummary(txs, [2], '2026-04');
    expect(ws2Summary.pendingReimbursementPaise).toBe(50_000);
    expect(ws2Summary.expensePaise).toBe(25_000);

    const ws1Summary = computeWorkspaceMonthSummary(txs, [1], '2026-04');
    expect(ws1Summary.pendingReimbursementPaise).toBe(99_900);
  });

  test('strict workspace isolation in summaries, top expenses, categories, budgets, and yearly bars', () => {
    const txs: MoneyTransaction[] = [
      makeTx({ id: 1, workspaceId: 1, categoryId: 10, amountPaise: 40_000, date: '2026-04-05' }),
      makeTx({ id: 2, workspaceId: 2, categoryId: 10, amountPaise: 90_000, date: '2026-04-05' }),
      makeTx({ id: 3, workspaceId: 3, categoryId: 20, amountPaise: 15_000, date: '2026-04-06' }),
    ];

    const budget: MoneyBudget = {
      id: 1,
      workspaceId: 1,
      categoryId: 10,
      month: '2026-04',
      limitPaise: 50_000,
    };

    expect(computeCategoryBreakdown(txs, [1], '2026-04')).toEqual([
      { categoryId: 10, spentPaise: 40_000 },
    ]);
    expect(computeTopExpenses(txs, [1], '2026-04').map((t) => t.id)).toEqual([1]);
    expect(computeBudgetProgress(budget, txs)).toEqual({
      spentPaise: 40_000,
      limitPaise: 50_000,
      ratio: 0.8,
      overBudget: false,
    });
    const yearBars = computeYearMonthlyBars(txs, [1, 3], 2026);
    expect(yearBars[3]).toEqual({
      month: '2026-04',
      incomePaise: 0,
      expensePaise: 55_000,
    });
  });

  test('1000 randomized transactions satisfy exact integer balance and closing(m)==opening(m+1)', () => {
    const acc1 = makeAccount({ id: 1, openingPaise: 1_000_000, openingDate: '2026-01-01' });
    const acc2 = makeAccount({
      id: 2,
      name: 'Bank',
      type: 'bank',
      openingPaise: 500_000,
      openingDate: '2026-01-01',
    });

    // Deterministic LCG PRNG so test is 100% reproducible
    let seed = 421337;
    const nextInt = (max: number): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed % max;
    };

    const txs: MoneyTransaction[] = [];
    let expectedTotalDelta = 0;

    for (let i = 1; i <= 1000; i += 1) {
      const monthNum = 1 + nextInt(6); // Jan..Jun 2026
      const { end } = getMonthDateBounds(`2026-${String(monthNum).padStart(2, '0')}`);
      const maxDay = Number(end.slice(-2));
      const day = 1 + nextInt(maxDay);
      const date = `2026-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const amountPaise = 100 + nextInt(50_000);
      const roll = nextInt(3);
      const sourceAcc = nextInt(2) === 0 ? 1 : 2;
      const wsId = 1 + nextInt(4);

      if (roll === 0) {
        txs.push(
          makeTx({
            id: i,
            workspaceId: wsId,
            accountId: sourceAcc,
            kind: 'income',
            amountPaise,
            date,
          })
        );
        expectedTotalDelta += amountPaise;
      } else if (roll === 1) {
        txs.push(
          makeTx({
            id: i,
            workspaceId: wsId,
            accountId: sourceAcc,
            kind: 'expense',
            amountPaise,
            date,
          })
        );
        expectedTotalDelta -= amountPaise;
      } else {
        const destAcc = sourceAcc === 1 ? 2 : 1;
        txs.push(
          makeTx({
            id: i,
            workspaceId: wsId,
            accountId: sourceAcc,
            transferAccountId: destAcc,
            kind: 'transfer',
            amountPaise,
            date,
          })
        );
      }
    }

    const months = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'];
    for (let i = 0; i < months.length; i += 1) {
      const m = months[i]!;
      const s1 = computeAccountMonthSummary(acc1, txs, m);
      const s2 = computeAccountMonthSummary(acc2, txs, m);

      expect(Number.isSafeInteger(s1.closingPaise)).toBe(true);
      expect(Number.isSafeInteger(s2.closingPaise)).toBe(true);
      expect(s1.closingPaise).toBe(
        s1.openingPaise +
          s1.incomePaise -
          s1.expensePaise +
          s1.transfersInPaise -
          s1.transfersOutPaise
      );

      if (i < months.length - 1) {
        const nextMonth = months[i + 1]!;
        expect(s1.closingPaise).toBe(computeAccountMonthSummary(acc1, txs, nextMonth).openingPaise);
        expect(s2.closingPaise).toBe(computeAccountMonthSummary(acc2, txs, nextMonth).openingPaise);
      }
    }

    const finalAcc1 = computeAccountMonthSummary(acc1, txs, '2026-06').closingPaise;
    const finalAcc2 = computeAccountMonthSummary(acc2, txs, '2026-06').closingPaise;
    expect(finalAcc1 + finalAcc2).toBe(acc1.openingPaise + acc2.openingPaise + expectedTotalDelta);
  });

  test('buildTransactionsCsv escapes notes safely and formats INR cleanly', () => {
    const csv = buildTransactionsCsv({
      transactions: [
        makeTx({
          id: 7,
          workspaceId: 1,
          accountId: 1,
          kind: 'expense',
          amountPaise: 12345,
          categoryId: 10,
          date: '2026-04-09',
          note: 'Tea, snacks "client"',
          reimbursable: true,
        }),
      ],
      workspaceNameById: new Map([[1, 'Office']]),
      accountNameById: new Map([[1, 'UPI']]),
      categoryNameById: new Map([[10, 'Client Lunch']]),
    });

    expect(csv).toContain('id,date,workspace,account,kind,amount_paise,amount_inr');
    expect(csv).toContain(
      '7,2026-04-09,Office,UPI,expense,12345,123.45,Client Lunch,"Tea, snacks ""client""",yes,'
    );
  });
});
