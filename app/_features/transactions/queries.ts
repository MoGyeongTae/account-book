import {
  keepPreviousData,
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useToast } from "../../_stores/useToast";
import { useCanFetch } from "../auth/useCanFetch";
import {
  createTransaction,
  fetchMonthSummary,
  fetchTransactionsInRange,
  removeTransaction,
  searchTransactions,
  updateTransaction,
} from "./api";
import { installmentKeys } from "../installments/keys";
import type { RecurringFilters } from "../recurring/filters";
import type { SearchParams } from "./search";
import type { TransactionInput } from "./types";

/**
 * 기간 목록, 검색 결과, 월 요약을 같은 루트 키 아래에 둔다.
 * 루트 키 하나만 무효화하면 요약·캘린더·선택일 내역·카테고리·내역 검색이 함께 다시 받아진다.
 * 내역·정기·할부·카테고리 변경은 모두 이 루트 키를 무효화한다.
 */
export const transactionKeys = {
  all: ["transactions"] as const,
  range: (from: string, to: string) =>
    [...transactionKeys.all, "range", from, to] as const,
  search: (params: SearchParams) =>
    [...transactionKeys.all, "search", params] as const,
  summary: (month: string, filters: RecurringFilters) =>
    [
      ...transactionKeys.all,
      "summary",
      month,
      {
        includeRecurringExpense: filters.includeRecurringExpense,
        includeRecurringIncome: filters.includeRecurringIncome,
      },
    ] as const,
};

/**
 * from ~ to(양 끝 포함) 거래 목록. 캘린더 그리드와 예산 기간을 함께 덮는 범위를 받는다.
 * 반복 규칙 항목(예정 포함)은 늘 함께 받는다. '고정 지출/수입 포함'을 끄면 화면이 그 항목을 흐리게 그리고 합계에서 뺀다.
 */
export function rangeTransactionsQuery(from: string, to: string) {
  return queryOptions({
    queryKey: transactionKeys.range(from, to),
    queryFn: () => fetchTransactionsInRange(from, to),
  });
}

/** 고정 지출/수입 포함 설정을 반영한 합계(요약·예산·카테고리) */
export function monthSummaryQuery(month: string, filters: RecurringFilters) {
  return queryOptions({
    queryKey: transactionKeys.summary(month, filters),
    queryFn: () => fetchMonthSummary(month, filters),
  });
}

export function useRangeTransactions(
  range: { from: string; to: string },
  enabled = true,
) {
  const canFetch = useCanFetch();
  return useQuery({
    ...rangeTransactionsQuery(range.from, range.to),
    enabled: canFetch && enabled,
    placeholderData: keepPreviousData,
  });
}

/**
 * 거래 내역 검색(50건씩). 조건을 바꾸는 동안에는 이전 결과를 남긴다.
 * 이전 결과를 새 정렬의 모양(날짜 그룹/단일 리스트)으로 그리지 않도록 페이지에 조건을 함께 담는다.
 */
export function useSearchTransactions(params: SearchParams, enabled: boolean) {
  const canFetch = useCanFetch();
  return useInfiniteQuery({
    queryKey: transactionKeys.search(params),
    queryFn: async ({ pageParam }) => ({
      ...(await searchTransactions(params, pageParam)),
      params,
    }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    enabled: canFetch && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useMonthSummary(
  month: string,
  filters: RecurringFilters,
  enabled = true,
) {
  const canFetch = useCanFetch();
  return useQuery({
    ...monthSummaryQuery(month, filters),
    enabled: canFetch && enabled,
    placeholderData: keepPreviousData,
  });
}

/**
 * 변경 후에는 모든 월의 목록과 요약을 무효화한다. 날짜를 다른 달로 옮기는 수정도 있어서
 * 해당 월만 고르기보다 전체를 다시 받는 편이 단순하고 안전하다.
 * Promise를 돌려줘서, 화면이 새 데이터를 받은 뒤에 시트가 닫히게 한다.
 */
function useInvalidateTransactions() {
  const queryClient = useQueryClient();
  // 할부 회차 내역을 고치거나 지우면 할부 진행 상황도 바뀌므로 할부 목록도 함께 다시 받는다.
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
      queryClient.invalidateQueries({ queryKey: installmentKeys.all }),
    ]);
}

export function useCreateTransaction() {
  const invalidate = useInvalidateTransactions();
  const showToast = useToast((state) => state.showToast);
  return useMutation({
    mutationFn: (input: TransactionInput) => createTransaction(input),
    onSuccess: () => {
      showToast("내역을 저장했습니다");
      return invalidate();
    },
  });
}

export function useUpdateTransaction() {
  const invalidate = useInvalidateTransactions();
  const showToast = useToast((state) => state.showToast);
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TransactionInput }) =>
      updateTransaction(id, input),
    onSuccess: () => {
      showToast("내역을 수정했습니다");
      return invalidate();
    },
  });
}

export function useRemoveTransaction() {
  const invalidate = useInvalidateTransactions();
  const showToast = useToast((state) => state.showToast);
  return useMutation({
    mutationFn: (id: string) => removeTransaction(id),
    onSuccess: () => {
      showToast("내역을 삭제했습니다");
      return invalidate();
    },
  });
}
