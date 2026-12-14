import {
  type ExpenseCategory,
  type IncomeCategory,
  getExpenseCategoryLabel,
  getIncomeCategoryLabel,
} from "../../_constants/categories";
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

export type CategoryShare = {
  category: ExpenseCategory;
  label: string;
  amount: number;
  /** 0 ~ 1 */
  ratio: number;
};

export function selectExpenseByCategory(
  transactions: Transaction[],
): CategoryShare[] {
  const expenses = transactions.filter(
    (transaction): transaction is ExpenseTransaction =>
      transaction.type === "expense",
  );
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  if (total === 0) return [];

  const byCategory = new Map<ExpenseCategory, number>();
  for (const expense of expenses) {
    byCategory.set(
      expense.category,
      (byCategory.get(expense.category) ?? 0) + expense.amount,
    );
  }

  return [...byCategory.entries()]
    .map(([category, amount]) => ({
      category,
      label: getExpenseCategoryLabel(category),
      amount,
      ratio: amount / total,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function getCategoryLabel(
  item:
    | { type: "income"; category: IncomeCategory }
    | { type: "expense"; category: ExpenseCategory },
) {
  return item.type === "income"
    ? getIncomeCategoryLabel(item.category)
    : getExpenseCategoryLabel(item.category);
}
