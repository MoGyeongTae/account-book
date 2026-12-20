import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useToast } from "../../_stores/useToast";
import { useCanFetch } from "../auth/useCanFetch";
import { installmentKeys } from "../installments/keys";
import { recurringKeys } from "../recurring/queries";
import { transactionKeys } from "../transactions/queries";
import type { TransactionType } from "../transactions/types";
import {
  createCategory,
  fetchCategories,
  removeCategory,
  reorderCategories,
  updateCategory,
} from "./api";
import type { CategoryInput, CategoryList, CategoryPatch } from "./types";

export const categoryKeys = {
  all: ["categories"] as const,
  list: () => [...categoryKeys.all, "list"] as const,
};

export function categoriesQuery() {
  return queryOptions({
    queryKey: categoryKeys.list(),
    queryFn: fetchCategories,
  });
}

/** 내 카테고리 목록(유형마다 sortOrder 오름차순) */
export function useCategories() {
  return useQuery({ ...categoriesQuery(), enabled: useCanFetch() });
}

/** 한 유형의 카테고리(순서대로). 불러오는 중이면 undefined */
export function useTypeCategories(type: TransactionType) {
  const query = useCategories();
  return { ...query, categories: query.data?.[type] };
}

/**
 * 카테고리를 바꾸면 이름·색·순서가 들어간 모든 화면이 달라진다.
 * 카테고리 목록과 거래 루트 키(목록·월 요약·월별 추이), 정기 내역, 할부를 모두 다시 받는다.
 * 대체 이동 삭제는 거래·반복·할부의 카테고리도 바꾼다.
 * Promise를 돌려줘서 화면이 새 데이터를 받은 뒤에 인라인 폼을 닫게 한다.
 */
function useInvalidateCategories() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
      queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
      queryClient.invalidateQueries({ queryKey: recurringKeys.all }),
      queryClient.invalidateQueries({ queryKey: installmentKeys.all }),
    ]);
}

export function useCreateCategory() {
  const invalidate = useInvalidateCategories();
  const showToast = useToast((state) => state.showToast);
  return useMutation({
    mutationFn: (input: CategoryInput) => createCategory(input),
    onSuccess: () => {
      showToast("카테고리를 추가했습니다");
      return invalidate();
    },
  });
}

export function useUpdateCategory() {
  const invalidate = useInvalidateCategories();
  const showToast = useToast((state) => state.showToast);
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: CategoryPatch }) =>
      updateCategory(id, patch),
    onSuccess: () => {
      showToast("카테고리를 수정했습니다");
      return invalidate();
    },
  });
}

/** 순서 변경은 목록을 먼저 바꿔 보여 주고(낙관적 갱신), 실패하면 되돌린다. */
export function useReorderCategories() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: ({
      type,
      orderedIds,
    }: {
      type: TransactionType;
      orderedIds: string[];
    }) => reorderCategories(type, orderedIds),
    onMutate: async ({ type, orderedIds }) => {
      await queryClient.cancelQueries({ queryKey: categoryKeys.list() });
      const previous = queryClient.getQueryData<CategoryList>(
        categoryKeys.list(),
      );
      if (previous) {
        const byId = new Map(previous[type].map((item) => [item.id, item]));
        const reordered = orderedIds.flatMap((id, sortOrder) => {
          const item = byId.get(id);
          return item ? [{ ...item, sortOrder }] : [];
        });
        queryClient.setQueryData<CategoryList>(categoryKeys.list(), {
          ...previous,
          [type]: reordered,
        });
      }
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous)
        queryClient.setQueryData(categoryKeys.list(), context.previous);
    },
    onSettled: invalidate,
  });
}

export function useRemoveCategory() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateCategories();
  const showToast = useToast((state) => state.showToast);
  return useMutation({
    mutationFn: ({
      id,
      replacementCategoryId,
    }: {
      id: string;
      replacementCategoryId?: string;
    }) => removeCategory(id, replacementCategoryId),
    onSuccess: () => {
      showToast("카테고리를 삭제했습니다");
      return invalidate();
    },
    // 그사이 사용 건수가 바뀌었을 수 있으니(대체 필요 등) 목록을 다시 받아 확인 화면을 맞춘다.
    onError: () =>
      queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  });
}
