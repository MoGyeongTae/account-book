import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { budgetKeys } from "../budgets/queries";
import { transactionKeys } from "../transactions/queries";
import {
  createRecurringRule,
  fetchRecurringRules,
  removeRecurringRule,
  saveOccurrence,
  skipOccurrence,
  updateRecurringRule,
} from "./api";
import type {
  OccurrenceInput,
  RecurringRuleInput,
  RecurringRulePatch,
} from "./types";

export const recurringKeys = {
  all: ["recurring"] as const,
  list: () => [...recurringKeys.all, "list"] as const,
};

export function recurringRulesQuery() {
  return queryOptions({
    queryKey: recurringKeys.list(),
    queryFn: fetchRecurringRules,
  });
}

export function useRecurringRules(enabled = true) {
  return useQuery({ ...recurringRulesQuery(), enabled });
}

/**
 * 규칙과 발생분이 바뀌면 예정 항목이 들어간 목록·요약(캘린더, 선택일 내역, 카테고리),
 * 그 요약을 쓰는 예산 표시, 규칙 목록을 모두 다시 받는다.
 * Promise를 돌려줘서 화면이 새 데이터를 받은 뒤에 시트를 닫게 한다.
 */
function useInvalidateRecurring() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: recurringKeys.all }),
      queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
      queryClient.invalidateQueries({ queryKey: budgetKeys.all }),
    ]);
}

export function useCreateRecurringRule() {
  const invalidate = useInvalidateRecurring();
  return useMutation({
    mutationFn: (input: RecurringRuleInput) => createRecurringRule(input),
    onSuccess: invalidate,
  });
}

export function useUpdateRecurringRule() {
  const invalidate = useInvalidateRecurring();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: RecurringRulePatch }) =>
      updateRecurringRule(id, patch),
    onSuccess: invalidate,
  });
}

export function useRemoveRecurringRule() {
  const invalidate = useInvalidateRecurring();
  return useMutation({
    mutationFn: (id: string) => removeRecurringRule(id),
    onSuccess: invalidate,
  });
}

type OccurrenceTarget = { ruleId: string; month: string };

/** 그 달만 실제 내역으로 저장. PUT /recurring/:id/occurrences/:month */
export function useSaveOccurrence() {
  const invalidate = useInvalidateRecurring();
  return useMutation({
    mutationFn: ({
      ruleId,
      month,
      input,
    }: OccurrenceTarget & { input: OccurrenceInput }) =>
      saveOccurrence(ruleId, month, input),
    onSuccess: invalidate,
  });
}

/** 그 달 건너뛰기. DELETE /recurring/:id/occurrences/:month */
export function useSkipOccurrence() {
  const invalidate = useInvalidateRecurring();
  return useMutation({
    mutationFn: ({ ruleId, month }: OccurrenceTarget) =>
      skipOccurrence(ruleId, month),
    onSuccess: invalidate,
  });
}
