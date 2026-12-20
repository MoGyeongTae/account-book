import {
  keepPreviousData,
  queryOptions,
  useQuery,
} from "@tanstack/react-query";
import { useCanFetch } from "../auth/useCanFetch";
import type { RecurringFilters } from "../recurring/filters";
import { transactionKeys } from "../transactions/queries";
import { fetchSummaryTrend } from "./api";

/**
 * 월별 추이는 거래 루트 키 아래에 둔다. 내역·정기 내역·예산 시작일을 바꾸면
 * 거래 루트 키가 무효화되어 함께 다시 받는다. 예산 금액은 통계 화면에서 바꾸지 않고,
 * 화면에 다시 들어오면(staleTime 0) 새로 받는다.
 */
const trendKeys = {
  trend: (endMonth: string, months: number, filters: RecurringFilters) =>
    [
      ...transactionKeys.all,
      "trend",
      endMonth,
      months,
      {
        includeRecurringExpense: filters.includeRecurringExpense,
        includeRecurringIncome: filters.includeRecurringIncome,
      },
    ] as const,
};

export function summaryTrendQuery(
  endMonth: string,
  months: number,
  filters: RecurringFilters,
) {
  return queryOptions({
    queryKey: trendKeys.trend(endMonth, months, filters),
    queryFn: () => fetchSummaryTrend(endMonth, months, filters),
  });
}

export function useSummaryTrend(
  endMonth: string,
  months: number,
  filters: RecurringFilters,
) {
  return useQuery({
    ...summaryTrendQuery(endMonth, months, filters),
    enabled: useCanFetch(),
    placeholderData: keepPreviousData,
  });
}
