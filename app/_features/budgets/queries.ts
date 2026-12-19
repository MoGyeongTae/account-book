import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAccessToken } from "../auth/useAccessToken";
import { isApiEnabled } from "../../_lib/apiClient";
import { useToast } from "../../_stores/useToast";
import { transactionKeys } from "../transactions/queries";
import {
  fetchBudget,
  fetchBudgetSettings,
  removeBudget,
  saveBudget,
  saveBudgetSettings,
} from "./api";

/** 한 달을 바꾸면 이월로 이후 달이 모두 달라질 수 있어서, 변경 후에는 루트 키 전체를 무효화한다. */
export const budgetKeys = {
  all: ["budgets"] as const,
  month: (month: string) => [...budgetKeys.all, "month", month] as const,
  settings: () => [...budgetKeys.all, "settings"] as const,
};

export function monthBudgetQuery(month: string) {
  return queryOptions({
    queryKey: budgetKeys.month(month),
    queryFn: () => fetchBudget(month),
  });
}

export function budgetSettingsQuery() {
  return queryOptions({
    queryKey: budgetKeys.settings(),
    queryFn: fetchBudgetSettings,
    staleTime: 5 * 60_000,
  });
}

export function useMonthBudget(month: string) {
  return useQuery({
    ...monthBudgetQuery(month),
    placeholderData: keepPreviousData,
  });
}

/**
 * 예산 시작일. 헤더(로그인 전에도 그려진다)에서도 쓰므로 실연동 모드에서는
 * 토큰이 있을 때만 부른다.
 */
export function useBudgetSettings() {
  const token = useAccessToken();
  return useQuery({
    ...budgetSettingsQuery(),
    enabled: !isApiEnabled || Boolean(token),
  });
}

function useInvalidateBudgets() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: budgetKeys.all });
}

/** 저장(amount) 또는 해제(null). PUT /budgets/:month */
export function useSaveBudget() {
  const invalidate = useInvalidateBudgets();
  const showToast = useToast((state) => state.showToast);
  return useMutation({
    mutationFn: ({ month, amount }: { month: string; amount: number | null }) =>
      saveBudget(month, amount),
    onSuccess: (_budget, { amount }) => {
      showToast(
        amount === null ? "예산을 해제했습니다" : "예산을 저장했습니다",
      );
      return invalidate();
    },
  });
}

/**
 * 예산 편집 저장. 시작일이 바뀌었으면 PUT /budgets/settings를 먼저 보내고,
 * 금액이 있으면 PUT /budgets/:month를 보낸다. 시작일은 요약·내역 기간도 바꾸므로
 * 예산과 거래(요약 포함) 캐시를 함께 무효화한다.
 */
export function useSaveBudgetChanges() {
  const queryClient = useQueryClient();
  const showToast = useToast((state) => state.showToast);
  return useMutation({
    mutationFn: async ({
      month,
      amount,
      cycleStartDay,
    }: {
      month: string;
      /** undefined면 금액은 보내지 않는다. */
      amount?: number;
      /** undefined면 시작일은 보내지 않는다. */
      cycleStartDay?: number;
    }) => {
      if (cycleStartDay !== undefined) await saveBudgetSettings(cycleStartDay);
      if (amount !== undefined) await saveBudget(month, amount);
    },
    onSuccess: (_data, { amount }) => {
      // 금액과 시작일을 함께 바꿔도 토스트는 한 번만 띄운다.
      showToast(
        amount === undefined
          ? "예산 기준일을 변경했습니다"
          : "예산을 저장했습니다",
      );
    },
    onSettled: (_data, _error, variables) => {
      // 시작일 저장 뒤 금액 저장만 실패해도 기간은 바뀌었으므로 실패해도 무효화한다.
      if (variables.cycleStartDay === undefined) {
        return queryClient.invalidateQueries({ queryKey: budgetKeys.all });
      }
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: budgetKeys.all }),
        queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
      ]);
    },
  });
}

/** 이 달 기록을 지워 이전 달 예산을 따른다. DELETE /budgets/:month */
export function useRemoveBudget() {
  const invalidate = useInvalidateBudgets();
  const showToast = useToast((state) => state.showToast);
  return useMutation({
    mutationFn: (month: string) => removeBudget(month),
    onSuccess: () => {
      showToast("이전 달 예산을 따르도록 변경했습니다");
      return invalidate();
    },
  });
}
