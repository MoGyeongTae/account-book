import type { CategoryRef } from "../categories/types";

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
  /** 무이자 할부 회차 내역이면 할부 계획 id. 그 밖에는 null/없음. */
  installmentPlanId?: string | null;
  /** 회차(1 ~ 36). 선결제로 합친 내역이면 첫 회차 */
  installmentIndex?: number | null;
  /** 선결제로 합친 내역의 마지막 회차. 한 회차면 null */
  installmentEndIndex?: number | null;
  /** 할부 계획의 총 개월 수 */
  installmentTotalMonths?: number | null;
  /** 선결제한 회차 */
  isPrepaid?: boolean;
};

export type Transaction = TransactionBase & {
  type: TransactionType;
  /** 내 카테고리 id. 유형(type)과 같은 유형의 카테고리다. */
  categoryId: string;
  /** 응답에 붙는 카테고리 이름·색. 카테고리를 바꾸면 다음 응답부터 바뀐다. */
  category: CategoryRef;
};

export type ExpenseTransaction = Transaction & { type: "expense" };

type RecurringMeta =
  | "recurringRuleId"
  | "recurringMonth"
  | "isUpcoming"
  | "installmentPlanId"
  | "installmentIndex"
  | "installmentEndIndex"
  | "installmentTotalMonths"
  | "isPrepaid";

/** 생성/수정 요청 본문. id와 반복 규칙·할부 정보는 저장소(서버)가 정한다. */
export type TransactionInput = Omit<
  Transaction,
  "id" | "category" | RecurringMeta
>;

/** 반복 규칙의 한 달 발생분이면 규칙 id와 달을 돌려준다. */
export function getOccurrence(transaction: Transaction) {
  return transaction.recurringRuleId && transaction.recurringMonth
    ? { ruleId: transaction.recurringRuleId, month: transaction.recurringMonth }
    : null;
}

/** 할부 회차 내역이면 계획 id와 회차 정보를 돌려준다. */
export function getInstallment(transaction: Transaction) {
  if (!transaction.installmentPlanId || !transaction.installmentIndex)
    return null;
  return {
    planId: transaction.installmentPlanId,
    index: transaction.installmentIndex,
    endIndex: transaction.installmentEndIndex ?? null,
    totalMonths: transaction.installmentTotalMonths ?? null,
    isPrepaid: Boolean(transaction.isPrepaid),
  };
}

/** "2/6", 선결제로 합친 내역이면 "1~3/6". 총 개월 수를 모르면 분모를 뺀다. */
export function formatInstallmentRange(
  installment: NonNullable<ReturnType<typeof getInstallment>>,
) {
  const range =
    installment.endIndex && installment.endIndex !== installment.index
      ? `${installment.index}~${installment.endIndex}`
      : String(installment.index);
  return installment.totalMonths
    ? `${range}/${installment.totalMonths}`
    : range;
}

/**
 * 정기·할부 내역의 짧은 라벨. 아직 오지 않은 예정 항목은 '예정', 일반 내역은 null.
 * 할부는 '할부 2/6', 선결제는 '할부 1/3 · 선결제', 여러 회차를 합친 선결제는 '할부 1~2/3 · 선결제'.
 */
export function getTransactionLabel(transaction: Transaction) {
  const installment = getInstallment(transaction);
  if (installment)
    return `할부 ${formatInstallmentRange(installment)}${installment.isPrepaid ? " · 선결제" : ""}`;
  if (transaction.isUpcoming) return "예정";
  if (getOccurrence(transaction)) return "정기";
  return null;
}
