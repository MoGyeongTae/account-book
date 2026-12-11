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
  /**
   * 반복 규칙(정기 내역)에서 온 항목이면 규칙 id. 저장하지 않은 예정 항목과
   * 한 달만 수정해 저장한 발생분 모두 있다. 직접 만든 내역은 null/없음.
   */
  recurringRuleId?: string | null;
  /** 반복 규칙 발생분의 달 (YYYY-MM) */
  recurringMonth?: string | null;
  /** 반복 규칙의 아직 오지 않은(오늘 이후) 예정 항목 */
  isUpcoming?: boolean;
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

type RecurringMeta = "recurringRuleId" | "recurringMonth" | "isUpcoming";

/** 생성/수정 요청 본문. id와 반복 규칙 정보는 저장소(서버)가 정한다. */
export type TransactionInput =
  | Omit<IncomeTransaction, "id" | RecurringMeta>
  | Omit<ExpenseTransaction, "id" | RecurringMeta>;

/** 반복 규칙의 한 달 발생분이면 규칙 id와 달을 돌려준다. */
export function getOccurrence(transaction: Transaction) {
  return transaction.recurringRuleId && transaction.recurringMonth
    ? { ruleId: transaction.recurringRuleId, month: transaction.recurringMonth }
    : null;
}
