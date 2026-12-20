import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToday } from "../../_lib/useToday";
import { useToast } from "../../_stores/useToast";
import { useCanFetch } from "../auth/useCanFetch";
import { budgetKeys } from "../budgets/queries";
import { transactionKeys } from "../transactions/queries";
import {
  createInstallment,
  fetchInstallments,
  prepayInstallment,
  removeInstallment,
} from "./api";
import { installmentKeys } from "./keys";
import type { InstallmentInput, PrepayInput } from "./types";

export function useInstallments(enabled = true) {
  const today = useToday();
  const canFetch = useCanFetch();
  return useQuery({
    queryKey: installmentKeys.list(today),
    queryFn: () => fetchInstallments(today),
    enabled: canFetch && enabled,
  });
}

/**
 * 할부를 바꾸면 회차 내역이 들어간 목록·요약·월별 추이(거래 루트 키 아래), 예산, 할부 목록을 모두 다시 받는다.
 * Promise를 돌려줘서 화면이 새 데이터를 받은 뒤에 시트를 닫거나 패널을 접게 한다.
 */
function useInvalidateInstallments() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: installmentKeys.all }),
      queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
      queryClient.invalidateQueries({ queryKey: budgetKeys.all }),
    ]);
}

export function useCreateInstallment() {
  const invalidate = useInvalidateInstallments();
  const showToast = useToast((state) => state.showToast);
  return useMutation({
    mutationFn: (input: InstallmentInput) => createInstallment(input),
    onSuccess: () => {
      showToast("할부 내역을 등록했습니다");
      return invalidate();
    },
  });
}

export function usePrepayInstallment() {
  const invalidate = useInvalidateInstallments();
  const today = useToday();
  const showToast = useToast((state) => state.showToast);
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: PrepayInput }) =>
      prepayInstallment(id, input, today),
    onSuccess: () => {
      showToast("선결제를 반영했습니다");
      return invalidate();
    },
  });
}

export function useRemoveInstallment() {
  const invalidate = useInvalidateInstallments();
  const showToast = useToast((state) => state.showToast);
  return useMutation({
    mutationFn: (id: string) => removeInstallment(id),
    onSuccess: () => {
      showToast("할부 내역을 삭제했습니다");
      return invalidate();
    },
  });
}
