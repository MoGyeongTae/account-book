"use client";

import type { TransactionType } from "../../_features/transactions/types";
import { useCategoryManager } from "../../_stores";

/**
 * '카테고리별 지출' 제목과 내역 카테고리 필터 옆 '연필 + 관리' 버튼. 1px 보더의 컴팩트한 버튼이라 라이트·다크 모두 눌리는 곳으로 바로 보인다.
 * 카테고리 관리 드로어를 type 탭(기본 지출)으로 연다.
 */
export default function EditCategoriesButton({
  type = "expense",
}: {
  type?: TransactionType;
}) {
  const open = useCategoryManager((state) => state.open);
  return (
    <button
      type="button"
      onClick={() => open(type)}
      aria-label="카테고리 관리"
      title="카테고리 관리"
      className="-my-1 inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-line px-2 text-[12px] font-medium whitespace-nowrap text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none"
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-3 shrink-0"
        aria-hidden="true"
      >
        <path d="M10.5 3.5l2 2L6 12H4v-2l6.5-6.5z" />
      </svg>
      관리
    </button>
  );
}
