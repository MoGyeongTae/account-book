import type { Transaction } from "../transactions/types";

/**
 * 고정(반복 규칙) 항목을 합계에 넣을지. 서버 GET /transactions, /summary/monthly의
 * includeRecurringExpense / includeRecurringIncome(기본 true)과 같다.
 * false면 그 유형의 반복 항목을 날짜(지난 날·오늘·예정)와 관계없이 뺀다.
 * 예정 항목과 한 달만 수정해 저장한 발생분 모두 해당하고, 규칙을 지워 일반 내역이 된 발생분은 아니다.
 */
export type RecurringFilters = {
  includeRecurringExpense: boolean;
  includeRecurringIncome: boolean;
};

export const DEFAULT_RECURRING_FILTERS: RecurringFilters = {
  includeRecurringExpense: true,
  includeRecurringIncome: true,
};

/** 반복 규칙에서 온 항목인지(서버 응답의 isRecurring과 같다) */
export function isRecurringItem(transaction: Transaction) {
  return Boolean(transaction.recurringRuleId && transaction.recurringMonth);
}

/** 필터 때문에 합계에서 빠지는 항목인지 */
export function isExcludedByFilters(
  transaction: Transaction,
  filters: RecurringFilters,
) {
  if (!isRecurringItem(transaction)) return false;
  return transaction.type === "expense"
    ? !filters.includeRecurringExpense
    : !filters.includeRecurringIncome;
}
