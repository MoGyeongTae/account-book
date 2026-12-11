import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createTransaction,
  fetchMonthSummary,
  fetchTransactionsInRange,
  removeTransaction,
  updateTransaction,
} from "./api";
import type { TransactionInput } from "./types";

/**
 * 기간 목록과 월 요약을 같은 루트 키 아래에 둔다.
 * 루트 키 하나만 무효화하면 요약·캘린더·선택일 내역·카테고리가 함께 다시 받아진다.
 */
export const transactionKeys = {
  all: ["transactions"] as const,
  range: (from: string, to: string) =>
    [...transactionKeys.all, "range", from, to] as const,
  summary: (month: string, includeUpcoming: boolean) =>
    [...transactionKeys.all, "summary", month, { includeUpcoming }] as const,
};

/**
 * from ~ to(양 끝 포함) 거래 목록. 캘린더 그리드와 예산 기간을 함께 덮는 범위를 받는다.
 * 반복 규칙 예정 항목은 늘 함께 받는다. '예정 포함'을 끄면 화면이 isUpcoming으로 흐리게 그리고 합계에서 뺀다.
 */
export function rangeTransactionsQuery(from: string, to: string) {
  return queryOptions({
    queryKey: transactionKeys.range(from, to),
    queryFn: () => fetchTransactionsInRange(from, to),
  });
}

/** includeUpcoming이 false면 오늘 이후의 예정 항목을 뺀 합계(요약·예산·카테고리) */
export function monthSummaryQuery(month: string, includeUpcoming: boolean) {
  return queryOptions({
    queryKey: transactionKeys.summary(month, includeUpcoming),
    queryFn: () => fetchMonthSummary(month, includeUpcoming),
  });
}

export function useRangeTransactions(
  range: { from: string; to: string },
  enabled = true,
) {
  return useQuery({
    ...rangeTransactionsQuery(range.from, range.to),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useMonthSummary(
  month: string,
  includeUpcoming: boolean,
  enabled = true,
) {
  return useQuery({
    ...monthSummaryQuery(month, includeUpcoming),
    enabled,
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
  return () => queryClient.invalidateQueries({ queryKey: transactionKeys.all });
}

export function useCreateTransaction() {
  const invalidate = useInvalidateTransactions();
  return useMutation({
    mutationFn: (input: TransactionInput) => createTransaction(input),
    onSuccess: invalidate,
  });
}

export function useUpdateTransaction() {
  const invalidate = useInvalidateTransactions();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TransactionInput }) =>
      updateTransaction(id, input),
    onSuccess: invalidate,
  });
}

export function useRemoveTransaction() {
  const invalidate = useInvalidateTransactions();
  return useMutation({
    mutationFn: (id: string) => removeTransaction(id),
    onSuccess: invalidate,
  });
}
