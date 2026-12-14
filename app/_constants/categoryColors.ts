import type { ExpenseCategory } from "./categories";

/**
 * 지출 카테고리 색상의 단일 출처.
 * - `cssVar`: globals.css의 카테고리 토큰. 캔버스(Chart.js)는 이 값을 읽는다.
 * - `bgClass`: 같은 토큰의 Tailwind 배경 클래스(빌드 시 스캔되도록 리터럴로 둔다).
 * 홈 카테고리별 지출 막대·점과 통계 도넛·범례가 모두 이 맵을 쓴다.
 */
export const expenseCategoryColor: Record<
  ExpenseCategory,
  { cssVar: `--cat-${string}`; bgClass: string }
> = {
  FOOD: { cssVar: "--cat-food", bgClass: "bg-cat-food" },
  SHOPPING: { cssVar: "--cat-shopping", bgClass: "bg-cat-shopping" },
  TRANSPORT: { cssVar: "--cat-transport", bgClass: "bg-cat-transport" },
  MEDICAL: { cssVar: "--cat-medical", bgClass: "bg-cat-medical" },
  SUBSCRIPTION: {
    cssVar: "--cat-subscription",
    bgClass: "bg-cat-subscription",
  },
};

/** 범례·목록에서 쓰는 카테고리 색 점 모양(통계 범례와 동일) */
export const categoryDotClassName = "size-2.5 shrink-0 rounded-full";
