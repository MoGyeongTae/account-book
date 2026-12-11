import type { BudgetPeriod } from "./period";

/**
 * 월 예산. 서버 GET/PUT /api/budgets 응답과 같은 모양이다.
 *
 * 예산은 이월된다. 요청한 달 이하에서 가장 최근 기록을 쓴다.
 *   - 기록이 없거나 그 기록이 해제(null)면  { amount: null, isInherited: false, sourceMonth: null }
 *   - 그 달 기록이면                        { amount, isInherited: false, sourceMonth: month }
 *   - 이전 달 기록이면                      { amount, isInherited: true,  sourceMonth: <그 달> }
 */
export type Budget = {
  /** YYYY-MM */
  month: string;
  /** 원 단위 정수. null이면 예산 없음 */
  amount: number | null;
  isInherited: boolean;
  /** 적용 중인 기록의 달 (YYYY-MM). 예산이 없으면 null */
  sourceMonth: string | null;
  /** GET /api/budgets에만 있다. PUT 응답에는 없다. */
  cycleStartDay?: number;
  /** 이 예산 월이 덮는 날짜 범위 (GET에만 있다) */
  period?: BudgetPeriod;
};

/** GET/PUT /api/budgets/settings */
export type BudgetSettings = {
  /** 예산 시작일 1 ~ 28 */
  cycleStartDay: number;
};

/** 서버 CHECK 제약과 같은 예산 범위 */
export const MIN_BUDGET = 1;
export const MAX_BUDGET = 1_000_000_000;

/** 이 달에 따로 정한 예산이 있는지. 있으면 DELETE로 이전 달 예산을 다시 따를 수 있다. */
export function hasOwnBudget(budget: Budget) {
  return !budget.isInherited && budget.sourceMonth === budget.month;
}
