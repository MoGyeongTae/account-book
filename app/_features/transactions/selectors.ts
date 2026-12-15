import type { ExpenseTransaction, Transaction } from "./types";

/** 하루 지출 합계가 이 금액 이상이면 '큰 지출'로 강조한다. */
const LARGE_EXPENSE_THRESHOLD = 100_000;

export type Totals = { income: number; expense: number };

export function sumTotals(transactions: Transaction[]): Totals {
  return transactions.reduce<Totals>(
    (totals, transaction) => {
      totals[transaction.type] += transaction.amount;
      return totals;
    },
    { income: 0, expense: 0 },
  );
}

export function selectMonthSummary(transactions: Transaction[]) {
  const { income, expense } = sumTotals(transactions);
  return { income, expense, balance: income - expense };
}

export function selectDailyTotals(transactions: Transaction[]) {
  const byDate = new Map<string, Totals>();
  for (const transaction of transactions) {
    const totals = byDate.get(transaction.date) ?? { income: 0, expense: 0 };
    totals[transaction.type] += transaction.amount;
    byDate.set(transaction.date, totals);
  }
  return byDate;
}

export function selectDayTransactions(
  transactions: Transaction[],
  date: string,
) {
  return transactions.filter((transaction) => transaction.date === date);
}

export function isLargeExpense(amount: number) {
  return amount >= LARGE_EXPENSE_THRESHOLD;
}

/** 카테고리별 지출 한 줄. 이름·색은 사용자 카테고리의 현재 값이다. */
export type CategoryShare = {
  categoryId: string;
  label: string;
  /** 색상 프리셋 키 */
  color: string;
  amount: number;
  /** 0 ~ 1 */
  ratio: number;
};

/**
 * 지출 카테고리별 합계. 서버 byCategory와 같이 금액 내림차순, 같으면 카테고리 순서(order).
 * order가 없는 카테고리는 뒤로 보낸다.
 */
export function selectExpenseByCategory(
  transactions: Transaction[],
  order: ReadonlyMap<string, number> = new Map(),
): CategoryShare[] {
  const expenses = transactions.filter(
    (transaction): transaction is ExpenseTransaction =>
      transaction.type === "expense",
  );
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  if (total === 0) return [];

  const byCategory = new Map<string, CategoryShare>();
  for (const expense of expenses) {
    const share = byCategory.get(expense.categoryId);
    if (share) share.amount += expense.amount;
    else
      byCategory.set(expense.categoryId, {
        categoryId: expense.categoryId,
        label: expense.category.name,
        color: expense.category.color,
        amount: expense.amount,
        ratio: 0,
      });
  }

  const rank = (id: string) => order.get(id) ?? Number.MAX_SAFE_INTEGER;
  return [...byCategory.values()]
    .map((share) => ({ ...share, ratio: share.amount / total }))
    .sort(
      (a, b) => b.amount - a.amount || rank(a.categoryId) - rank(b.categoryId),
    );
}
