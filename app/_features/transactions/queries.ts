import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createTransaction,
  fetchMonthTransactions,
  removeTransaction,
  updateTransaction,
} from "./api";
import type { TransactionInput } from "./types";

export const transactionKeys = {
  all: ["transactions"] as const,
  month: (month: string) => [...transactionKeys.all, "month", month] as const,
};

export function monthTransactionsQuery(month: string) {
  return queryOptions({
    queryKey: transactionKeys.month(month),
    queryFn: () => fetchMonthTransactions(month),
  });
}

export function useMonthTransactions(month: string) {
  return useQuery({
    ...monthTransactionsQuery(month),
    placeholderData: keepPreviousData,
  });
}

/**
 * 변경 후에는 모든 월 캐시를 무효화한다. 날짜를 다른 달로 옮기는 수정도 있어서
 * 해당 월만 고르기보다 전체를 다시 받는 편이 단순하고 안전하다.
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
