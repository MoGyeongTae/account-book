import type { CategoryColor } from "../../_constants/categoryColors";
import type { TransactionType } from "../transactions/types";

/*
 * 사용자별 카테고리. 서버 GET/POST/PATCH /api/categories 응답과 같은 모양이다.
 * 유형(수입/지출)마다 1 ~ 10개, 이름은 앞뒤 공백을 빼고 1 ~ 12자(글자 수), 같은 유형 안에서 겹치지 않는다.
 */

export const CATEGORY_COUNT_MIN = 1;
export const CATEGORY_COUNT_MAX = 10;
export const CATEGORY_NAME_MAX_LENGTH = 12;

/** 이 카테고리를 쓰는 항목 수. 0이 아니면 지울 때 대체 카테고리가 필요하다. */
export type CategoryUsage = {
  /** 거래 내역(할부 회차, 수정해서 저장한 반복 발생분 포함) */
  transactions: number;
  recurringRules: number;
  installments: number;
  total: number;
};

export type Category = {
  id: string;
  type: TransactionType;
  name: string;
  /** 색상 프리셋 키. 모르는 키는 화면에서 슬레이트로 그린다. */
  color: CategoryColor | (string & {});
  /** 유형 안에서의 표시 순서(0부터) */
  sortOrder: number;
  usageCount: CategoryUsage;
};

/** 거래·반복·할부 응답에 붙는 카테고리 요약 */
export type CategoryRef = { id: string; name: string; color: string };

export type CategoryList = {
  /** sortOrder 오름차순 */
  income: Category[];
  /** sortOrder 오름차순 */
  expense: Category[];
  limits: { min: number; max: number };
  colorPresets: string[];
};

export type CategoryInput = {
  type: TransactionType;
  name: string;
  /** 빼면 서버가 그 유형에서 아직 안 쓴 프리셋을 골라 준다. */
  color?: CategoryColor;
};

/** PATCH 본문. 이름과 색만 바꿀 수 있다(유형은 바꿀 수 없다). */
export type CategoryPatch = { name?: string; color?: CategoryColor };

/** 이름 길이(앞뒤 공백 제외, 글자 = 코드 포인트 수). 서버·DB와 같은 방식으로 센다. */
export function categoryNameLength(name: string) {
  return [...name.trim()].length;
}

/** 이름 검증. 같은 유형의 다른 카테고리와 이름이 겹치면 안 된다(대소문자 그대로 비교, 서버와 같다). */
export function validateCategoryName(
  name: string,
  siblings: readonly Pick<Category, "id" | "name">[],
  selfId?: string,
): string | undefined {
  const length = categoryNameLength(name);
  if (length === 0) return "이름을 입력해 주세요.";
  if (length > CATEGORY_NAME_MAX_LENGTH)
    return `이름은 ${CATEGORY_NAME_MAX_LENGTH}자 이하로 입력해 주세요.`;
  const trimmed = name.trim();
  if (siblings.some((item) => item.id !== selfId && item.name === trimmed))
    return "같은 이름의 카테고리가 이미 있어요.";
  return undefined;
}
