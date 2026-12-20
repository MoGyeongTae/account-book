import { type MockCategory, mockCategorySeed } from "./mockData";
import type { CategoryRef } from "./types";

const initialCategories = () => mockCategorySeed.map((item) => ({ ...item }));

/*
 * 목업 모드의 카테고리 저장소. 모듈 메모리에만 있어서 새로고침하면 기본 10개로 돌아간다.
 * 거래·반복·할부 목업은 categoryId만 믿고, 응답을 만들 때 resolveCategory로 현재 이름·색을 채운다.
 * 그래서 카테고리 이름·색을 바꾸면 서버처럼 이후 응답에 바로 반영된다.
 */
let categories: MockCategory[] = initialCategories();

export function getMockCategories(): readonly MockCategory[] {
  return categories;
}

export function setMockCategories(next: MockCategory[]) {
  categories = next;
}

export function resetMockCategories() {
  categories = initialCategories();
}

/** 유형 안에서 sortOrder 오름차순, 같으면 만든 순서 */
export function compareMockCategories(a: MockCategory, b: MockCategory) {
  return a.sortOrder - b.sortOrder || a.createdAt - b.createdAt;
}

export function getMockCategoryRef(id: string): CategoryRef {
  const category = categories.find((item) => item.id === id);
  return category
    ? { id, name: category.name, color: category.color }
    : { id, name: "알 수 없음", color: "slate" };
}

/** categoryId로 현재 카테고리 요약(category)을 채운 복사본 */
export function resolveCategory<T extends { categoryId: string }>(
  item: T,
): T & { category: CategoryRef } {
  return { ...item, category: getMockCategoryRef(item.categoryId) };
}

/** 카테고리별 정렬 키(유형 안 순서). 요약의 같은 금액 정렬에 쓴다. */
export function getMockCategoryOrder(): ReadonlyMap<string, number> {
  return new Map(
    [...categories]
      .sort(compareMockCategories)
      .map((category, index) => [category.id, index]),
  );
}

/** 서버와 같이, 내 카테고리이고 유형이 맞아야 거래·반복·할부에 쓸 수 있다(아니면 400). */
export function assertMockCategory(id: string, type: "income" | "expense") {
  const category = categories.find((item) => item.id === id);
  if (!category) throw new Error("카테고리를 찾을 수 없습니다.");
  if (category.type !== type)
    throw new Error("거래 유형에 맞지 않는 카테고리입니다.");
}
