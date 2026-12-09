import type {
  ExpenseCategory,
  IncomeCategory,
} from "../../_constants/categories";

export type TransactionType = "income" | "expense";

type TransactionBase = {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** 원 단위 정수 */
  amount: number;
  memo: string;
};

export type IncomeTransaction = TransactionBase & {
  type: "income";
  category: IncomeCategory;
};

export type ExpenseTransaction = TransactionBase & {
  type: "expense";
  category: ExpenseCategory;
};

export type Transaction = IncomeTransaction | ExpenseTransaction;
