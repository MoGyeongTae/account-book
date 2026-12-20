import { apiRequest } from "../../_lib/apiClient";
import { shouldUseMock } from "../auth/demoMode";
import {
  CATEGORY_COLORS,
  type CategoryColor,
  isCategoryColor,
  pickUnusedColor,
} from "../../_constants/categoryColors";
import { getMockPlans, setMockPlans } from "../installments/mockStore";
import { getMockRules, setMockRules } from "../recurring/mockStore";
import {
  getMockTransactions,
  setMockTransactions,
  wait,
} from "../transactions/mockStore";
import type { TransactionType } from "../transactions/types";
import type { MockCategory } from "./mockData";
import {
  compareMockCategories,
  getMockCategories,
  setMockCategories,
} from "./mockStore";
import {
  CATEGORY_COUNT_MAX,
  CATEGORY_COUNT_MIN,
  CATEGORY_NAME_MAX_LENGTH,
  type Category,
  type CategoryInput,
  type CategoryList,
  type CategoryPatch,
  categoryNameLength,
} from "./types";

/*
 * 카테고리 저장소. NEXT_PUBLIC_API_BASE_URL이 있으면 NestJS API를, 없거나 체험 중이면 메모리 목업을 쓴다.
 *
 *   fetchCategories    GET    /categories                 → CategoryList
 *   createCategory     POST   /categories                 → Category
 *   updateCategory     PATCH  /categories/:id             → Category (name, color만)
 *   reorderCategories  PATCH  /categories/reorder         → CategoryList
 *   removeCategory     DELETE /categories/:id?replacementCategoryId=<id>
 *
 * 목업은 서버와 같은 규칙을 따른다: 유형마다 1 ~ 10개, 이름 1 ~ 12자·같은 유형 안에서 중복 불가,
 * 색을 빼면 그 유형에서 안 쓴 프리셋, 쓰는 항목이 있으면 같은 유형의 대체 카테고리로 옮긴 뒤 삭제.
 */

const MESSAGES = {
  name: `카테고리 이름은 앞뒤 공백을 빼고 1 ~ ${CATEGORY_NAME_MAX_LENGTH}자여야 합니다.`,
  color: `색상은 ${CATEGORY_COLORS.join(", ")} 중 하나여야 합니다.`,
  notFound: "카테고리를 찾을 수 없습니다.",
  duplicateName: "같은 유형에 같은 이름의 카테고리가 이미 있습니다.",
  maxCount: `카테고리는 유형마다 최대 ${CATEGORY_COUNT_MAX}개까지 만들 수 있습니다.`,
  lastOne: `카테고리는 유형마다 최소 ${CATEGORY_COUNT_MIN}개가 있어야 합니다. 마지막 카테고리는 지울 수 없습니다.`,
  replacementRequired:
    "이 카테고리를 쓰는 거래·반복·할부가 있습니다. 옮길 카테고리를 골라 주세요.",
  replacementInvalid:
    "대체 카테고리는 지우려는 카테고리와 다른, 같은 유형의 내 카테고리여야 합니다.",
  orderedIdsMismatch:
    "순서를 바꿀 카테고리 목록이 현재 목록과 다릅니다. 새로고침 후 다시 시도해 주세요.",
} as const;

// ── 목업 저장소 ──
function usageOf(id: string) {
  const transactions = getMockTransactions().filter(
    (row) => row.categoryId === id,
  ).length;
  const recurringRules = getMockRules().filter(
    (rule) => rule.categoryId === id,
  ).length;
  const installments = getMockPlans().filter(
    (plan) => plan.categoryId === id,
  ).length;
  return {
    transactions,
    recurringRules,
    installments,
    total: transactions + recurringRules + installments,
  };
}

function toCategory(category: MockCategory): Category {
  return {
    id: category.id,
    type: category.type,
    name: category.name,
    color: category.color,
    sortOrder: category.sortOrder,
    usageCount: usageOf(category.id),
  };
}

function mockOfType(type: TransactionType) {
  return getMockCategories()
    .filter((category) => category.type === type)
    .sort(compareMockCategories);
}

function mockList(): CategoryList {
  return {
    income: mockOfType("income").map(toCategory),
    expense: mockOfType("expense").map(toCategory),
    limits: { min: CATEGORY_COUNT_MIN, max: CATEGORY_COUNT_MAX },
    colorPresets: [...CATEGORY_COLORS],
  };
}

function findMockCategory(id: string) {
  const category = getMockCategories().find((item) => item.id === id);
  if (!category) throw new Error(MESSAGES.notFound);
  return category;
}

function assertName(name: string) {
  const length = categoryNameLength(name);
  if (length < 1 || length > CATEGORY_NAME_MAX_LENGTH)
    throw new Error(MESSAGES.name);
}

function assertColor(
  color: string | undefined,
): asserts color is CategoryColor | undefined {
  if (color !== undefined && !isCategoryColor(color))
    throw new Error(MESSAGES.color);
}

function assertUniqueName(
  type: TransactionType,
  name: string,
  selfId?: string,
) {
  if (
    mockOfType(type).some(
      (category) => category.id !== selfId && category.name === name,
    )
  )
    throw new Error(MESSAGES.duplicateName);
}

let mockSequence = 0;

/** 거래·반복·할부가 가리키는 카테고리를 한 번에 바꾼다(서버의 한 트랜잭션과 같다). */
function moveUsages(fromId: string, toId: string) {
  setMockTransactions(
    getMockTransactions().map((row) =>
      row.categoryId === fromId ? { ...row, categoryId: toId } : row,
    ),
  );
  setMockRules(
    getMockRules().map((rule) =>
      rule.categoryId === fromId ? { ...rule, categoryId: toId } : rule,
    ),
  );
  setMockPlans(
    getMockPlans().map((plan) =>
      plan.categoryId === fromId ? { ...plan, categoryId: toId } : plan,
    ),
  );
}

const mockRepository = {
  async fetchCategories(): Promise<CategoryList> {
    await wait();
    return mockList();
  },
  async createCategory(input: CategoryInput): Promise<Category> {
    await wait();
    const name = input.name.trim();
    assertName(name);
    assertColor(input.color);
    const siblings = mockOfType(input.type);
    if (siblings.length >= CATEGORY_COUNT_MAX)
      throw new Error(MESSAGES.maxCount);
    assertUniqueName(input.type, name);
    mockSequence += 1;
    const created: MockCategory = {
      id: `local-cat-${Date.now().toString(36)}-${mockSequence}`,
      type: input.type,
      name,
      color: input.color ?? pickUnusedColor(siblings.map((item) => item.color)),
      sortOrder: Math.max(-1, ...siblings.map((item) => item.sortOrder)) + 1,
      createdAt: Date.now(),
    };
    setMockCategories([...getMockCategories(), created]);
    return toCategory(created);
  },
  async updateCategory(id: string, patch: CategoryPatch): Promise<Category> {
    await wait();
    const current = findMockCategory(id);
    const name = patch.name === undefined ? current.name : patch.name.trim();
    if (patch.name !== undefined) {
      assertName(name);
      assertUniqueName(current.type, name, id);
    }
    assertColor(patch.color);
    const updated: MockCategory = {
      ...current,
      name,
      color: patch.color ?? current.color,
    };
    setMockCategories(
      getMockCategories().map((item) => (item.id === id ? updated : item)),
    );
    return toCategory(updated);
  },
  async reorderCategories(
    type: TransactionType,
    orderedIds: string[],
  ): Promise<CategoryList> {
    await wait();
    const currentIds = mockOfType(type).map((item) => item.id);
    const ordered = new Set(orderedIds);
    if (
      ordered.size !== orderedIds.length ||
      orderedIds.length !== currentIds.length ||
      currentIds.some((id) => !ordered.has(id))
    )
      throw new Error(MESSAGES.orderedIdsMismatch);
    const order = new Map(orderedIds.map((id, index) => [id, index]));
    setMockCategories(
      getMockCategories().map((item) =>
        order.has(item.id)
          ? { ...item, sortOrder: order.get(item.id) ?? item.sortOrder }
          : item,
      ),
    );
    return mockList();
  },
  async removeCategory(id: string, replacementCategoryId?: string) {
    await wait();
    const target = findMockCategory(id);
    if (mockOfType(target.type).length <= CATEGORY_COUNT_MIN)
      throw new Error(MESSAGES.lastOne);
    if (replacementCategoryId !== undefined) {
      const replacement = getMockCategories().find(
        (item) => item.id === replacementCategoryId,
      );
      if (
        !replacement ||
        replacement.id === id ||
        replacement.type !== target.type
      )
        throw new Error(MESSAGES.replacementInvalid);
    }
    if (usageOf(id).total > 0) {
      if (replacementCategoryId === undefined)
        throw new Error(MESSAGES.replacementRequired);
      moveUsages(id, replacementCategoryId);
    }
    setMockCategories(getMockCategories().filter((item) => item.id !== id));
  },
};

// ── NestJS API ──
function categoryPath(id: string) {
  return `/categories/${encodeURIComponent(id)}`;
}

const apiRepository = {
  fetchCategories() {
    return apiRequest<CategoryList>("/categories", { auth: true });
  },
  createCategory(input: CategoryInput) {
    return apiRequest<Category>("/categories", {
      method: "POST",
      body: input,
      auth: true,
    });
  },
  updateCategory(id: string, patch: CategoryPatch) {
    return apiRequest<Category>(categoryPath(id), {
      method: "PATCH",
      body: patch,
      auth: true,
    });
  },
  reorderCategories(type: TransactionType, orderedIds: string[]) {
    return apiRequest<CategoryList>("/categories/reorder", {
      method: "PATCH",
      body: { type, orderedIds },
      auth: true,
    });
  },
  async removeCategory(id: string, replacementCategoryId?: string) {
    const query = replacementCategoryId
      ? `?${new URLSearchParams({ replacementCategoryId }).toString()}`
      : "";
    await apiRequest<void>(`${categoryPath(id)}${query}`, {
      method: "DELETE",
      auth: true,
    });
  },
};

/** 체험 모드는 실행 중에 바뀌므로 부를 때마다 고른다. */
function getRepository() {
  return shouldUseMock() ? mockRepository : apiRepository;
}

export function fetchCategories(): Promise<CategoryList> {
  return getRepository().fetchCategories();
}

export function createCategory(input: CategoryInput): Promise<Category> {
  return getRepository().createCategory(input);
}

export function updateCategory(
  id: string,
  patch: CategoryPatch,
): Promise<Category> {
  return getRepository().updateCategory(id, patch);
}

/** 그 유형의 카테고리 id 전부를 원하는 순서로 보낸다. */
export function reorderCategories(
  type: TransactionType,
  orderedIds: string[],
): Promise<CategoryList> {
  return getRepository().reorderCategories(type, orderedIds);
}

/** 쓰는 항목이 있으면 replacementCategoryId(같은 유형의 다른 카테고리)로 옮긴 뒤 지운다. */
export function removeCategory(
  id: string,
  replacementCategoryId?: string,
): Promise<void> {
  return getRepository().removeCategory(id, replacementCategoryId);
}
