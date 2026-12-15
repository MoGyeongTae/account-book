import type { CategoryColor } from "../../_constants/categoryColors";
import type { TransactionType } from "../transactions/types";
import type { CategoryRef } from "./types";

/*
 * 목업 기본 카테고리 10개. 서버가 가입할 때 만드는 기본 카테고리와 이름·색·순서가 같다.
 * 거래·반복·할부 목업 데이터가 이 id를 쓴다.
 */
export const MOCK_CATEGORY_ID = {
  FOOD: "cat-food",
  TRANSPORT: "cat-transport",
  SHOPPING: "cat-shopping",
  SUBSCRIPTION: "cat-subscription",
  MEDICAL: "cat-medical",
  SALARY: "cat-salary",
  SIDE_INCOME: "cat-side-income",
  INTEREST: "cat-interest",
  ALLOWANCE: "cat-allowance",
  REFUND: "cat-refund",
} as const;

export type MockCategory = {
  id: string;
  type: TransactionType;
  name: string;
  color: CategoryColor;
  sortOrder: number;
  /** 같은 sortOrder일 때 만든 순서 */
  createdAt: number;
};

const C = MOCK_CATEGORY_ID;

const seed: [
  id: string,
  type: TransactionType,
  name: string,
  color: CategoryColor,
][] = [
  [C.FOOD, "expense", "식비", "coral"],
  [C.TRANSPORT, "expense", "교통", "steel"],
  [C.SHOPPING, "expense", "쇼핑", "amber"],
  [C.SUBSCRIPTION, "expense", "구독", "plum"],
  [C.MEDICAL, "expense", "의료", "sage"],
  [C.SALARY, "income", "급여", "teal"],
  [C.SIDE_INCOME, "income", "부수입", "sage"],
  [C.INTEREST, "income", "이자", "steel"],
  [C.ALLOWANCE, "income", "용돈", "amber"],
  [C.REFUND, "income", "환급", "indigo"],
];

export const mockCategorySeed: readonly MockCategory[] = seed.map(
  ([id, type, name, color], index) => ({
    id,
    type,
    name,
    color,
    sortOrder: type === "expense" ? index : index - 5,
    createdAt: index,
  }),
);

/** 목업 데이터를 만들 때 쓰는 카테고리 요약. 읽을 때는 저장소의 현재 값으로 다시 채운다. */
export function seedCategoryRef(id: string): CategoryRef {
  const category = mockCategorySeed.find((item) => item.id === id);
  return category
    ? { id, name: category.name, color: category.color }
    : { id, name: "", color: "slate" };
}
