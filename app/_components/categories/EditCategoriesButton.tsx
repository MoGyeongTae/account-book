"use client";

import { useCategoryManager } from "../../_stores";

/**
 * '카테고리별 지출' 제목 옆 연필 버튼. 예산 옆 연필과 같은 톤(작은 muted 아이콘, 호버 시 진하게).
 * 카테고리 관리 드로어를 지출 탭으로 연다.
 */
export default function EditCategoriesButton() {
  const open = useCategoryManager((state) => state.open);
  return (
    <button
      type="button"
      onClick={() => open("expense")}
      aria-label="카테고리 관리"
      title="카테고리 관리"
      className="group -my-1.5 inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors duration-[180ms] hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none lg:size-7"
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-3 shrink-0 text-fg-muted transition-colors duration-[180ms] group-hover:text-fg motion-reduce:transition-none"
        aria-hidden="true"
      >
        <path d="M10.5 3.5l2 2L6 12H4v-2l6.5-6.5z" />
      </svg>
    </button>
  );
}
