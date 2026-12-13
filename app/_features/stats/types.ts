import type { BudgetPeriod } from "../budgets/period";
import type { CategoryShare } from "../transactions/selectors";

/** 통계 화면 기본 창 크기(개월). 서버 months 기본값과 같다. */
export const TREND_MONTHS = 6;

/** 월별 추이의 한 달. 같은 필터의 월별 요약(GET /summary/monthly)과 합계가 같다. */
export type TrendMonth = {
  /** 예산 월 (YYYY-MM) */
  month: string;
  /** 집계 기간(예산 시작일 기준, 양 끝 포함) */
  period: BudgetPeriod;
  income: number;
  expense: number;
  balance: number;
  /** 그 달에 적용되는 예산(이월 포함). 없으면 null */
  budgetAmount: number | null;
  /** 지출 카테고리별 합계, 금액 내림차순 */
  expenseByCategory: CategoryShare[];
};

export type TrendExtreme = { month: string; expense: number };

export type TrendStats = {
  /** 모든 달 지출 평균(반올림, 지출 0인 달 포함) */
  averageExpense: number;
  /** 지출이 0보다 큰 달 중 최대. 같으면 최근 달. 없으면 null */
  maxExpenseMonth: TrendExtreme | null;
  /** 지출이 0보다 큰 달 중 최소. 같으면 최근 달. 없으면 null */
  minExpenseMonth: TrendExtreme | null;
  /** 예산이 있는 달 수 */
  budgetTrackedMonths: number;
  /** 그중 지출 <= 예산인 달 수 */
  budgetAchievedMonths: number;
};

/** 화면이 쓰는 월별 추이 모델. 목업과 실서버가 같은 모양을 낸다. */
export type SummaryTrend = {
  /** 마지막 예산 월 (YYYY-MM) */
  endMonth: string;
  months: number;
  cycleStartDay: number;
  /** 오래된 달부터 */
  items: TrendMonth[];
  stats: TrendStats;
};
