/**
 * 카테고리 색상 프리셋의 단일 출처. 서버(account-book-server)의 colorPresets 키 10개와 같고,
 * 배열 순서는 색을 자동으로 고를 때의 우선순위다.
 * - `cssVar`: globals.css의 카테고리 토큰. 캔버스(Chart.js)는 이 값을 읽는다.
 * - `bgClass`: 같은 토큰의 Tailwind 배경 클래스(빌드 시 스캔되도록 리터럴로 둔다).
 * - `label`: 색상 피커의 스크린 리더용 이름.
 * 홈 카테고리별 지출 막대·점, 통계 도넛·범례, 내역·정기·할부 목록의 점이 모두 이 맵을 쓴다.
 */
export const CATEGORY_COLORS = [
  "coral",
  "amber",
  "steel",
  "sage",
  "plum",
  "rose",
  "ochre",
  "indigo",
  "teal",
  "slate",
] as const;

export type CategoryColor = (typeof CATEGORY_COLORS)[number];

export const categoryColor: Record<
  CategoryColor,
  { cssVar: `--cat-${string}`; bgClass: string; label: string }
> = {
  coral: { cssVar: "--cat-coral", bgClass: "bg-cat-coral", label: "코랄" },
  amber: { cssVar: "--cat-amber", bgClass: "bg-cat-amber", label: "앰버" },
  steel: { cssVar: "--cat-steel", bgClass: "bg-cat-steel", label: "스틸 블루" },
  sage: { cssVar: "--cat-sage", bgClass: "bg-cat-sage", label: "세이지" },
  plum: { cssVar: "--cat-plum", bgClass: "bg-cat-plum", label: "플럼" },
  rose: { cssVar: "--cat-rose", bgClass: "bg-cat-rose", label: "로즈" },
  ochre: { cssVar: "--cat-ochre", bgClass: "bg-cat-ochre", label: "오커" },
  indigo: { cssVar: "--cat-indigo", bgClass: "bg-cat-indigo", label: "인디고" },
  teal: { cssVar: "--cat-teal", bgClass: "bg-cat-teal", label: "틸" },
  slate: { cssVar: "--cat-slate", bgClass: "bg-cat-slate", label: "슬레이트" },
};

export function isCategoryColor(value: string): value is CategoryColor {
  return (CATEGORY_COLORS as readonly string[]).includes(value);
}

/** 서버가 모르는 키를 보내도 화면이 깨지지 않게 슬레이트로 그린다. */
export function getCategoryColor(color: string) {
  return categoryColor[isCategoryColor(color) ? color : "slate"];
}

/** 그 유형에서 아직 쓰지 않은 첫 프리셋. 모두 쓰고 있으면 첫 프리셋(서버와 같은 규칙). */
export function pickUnusedColor(used: Iterable<string>): CategoryColor {
  const usedSet = new Set(used);
  return (
    CATEGORY_COLORS.find((color) => !usedSet.has(color)) ?? CATEGORY_COLORS[0]
  );
}

/** 범례·목록에서 쓰는 카테고리 색 점 모양(통계 범례와 동일) */
export const categoryDotClassName = "size-2.5 shrink-0 rounded-full";
