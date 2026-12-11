import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { fetchBudget, removeBudget, saveBudget } from "./api";

/** 한 달을 바꾸면 이월로 이후 달이 모두 달라질 수 있어서, 변경 후에는 루트 키 전체를 무효화한다. */
export const budgetKeys = {
  all: ["budgets"] as const,
  month: (month: string) => [...budgetKeys.all, "month", month] as const,
};

export function monthBudgetQuery(month: string) {
  return queryOptions({
    queryKey: budgetKeys.month(month),
    queryFn: () => fetchBudget(month),
  });
}

export function useMonthBudget(month: string) {
  return useQuery({
    ...monthBudgetQuery(month),
    placeholderData: keepPreviousData,
  });
}

function useInvalidateBudgets() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: budgetKeys.all });
}

/** 저장(amount) 또는 해제(null). PUT /budgets/:month */
export function useSaveBudget() {
  const invalidate = useInvalidateBudgets();
  return useMutation({
    mutationFn: ({ month, amount }: { month: string; amount: number | null }) =>
      saveBudget(month, amount),
    onSuccess: invalidate,
  });
}

/** 이 달 기록을 지워 이전 달 예산을 따른다. DELETE /budgets/:month */
export function useRemoveBudget() {
  const invalidate = useInvalidateBudgets();
  return useMutation({
    mutationFn: (month: string) => removeBudget(month),
    onSuccess: invalidate,
  });
}
