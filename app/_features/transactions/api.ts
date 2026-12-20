import { apiRequest } from "../../_lib/apiClient";
import { shouldUseMock } from "../auth/demoMode";
import { getToday } from "../../_lib/date";
import { getMockCycleStartDay } from "../budgets/mockStore";
import { resolveBudgetPeriod } from "../budgets/period";
import {
  assertMockCategory,
  getMockCategoryOrder,
  resolveCategory,
} from "../categories/mockStore";
import {
  isExcludedByFilters,
  type RecurringFilters,
} from "../recurring/filters";
import {
  addMockSkip,
  getMockRules,
  getMockSkips,
} from "../recurring/mockStore";
import {
  isVirtualId,
  occurrenceKey,
  projectOccurrences,
} from "../recurring/projection";
import {
  type MonthSummaryModel,
  type ServerMonthlySummary,
  type ServerSearchResult,
  type ServerTransaction,
  summarizeTransactions,
  toMonthSummary,
  toServerInput,
  toTransaction,
  toTransactions,
} from "./adapters";
import {
  getMockTransactions,
  nextMockId,
  setMockTransactions,
  wait,
} from "./mockStore";
import {
  SEARCH_PAGE_SIZE,
  type SearchPage,
  type SearchParams,
  searchTransactionList,
} from "./search";
import type { Transaction, TransactionInput } from "./types";

/*
 * 거래 내역 저장소.
 * NEXT_PUBLIC_API_BASE_URL이 있으면 NestJS API를, 없거나 체험 중이면 메모리 목업을 쓴다.
 * 호출부(queries.ts)는 어느 쪽인지 모른다.
 *
 *   fetchTransactionsInRange GET   /transactions?from=YYYY-MM-DD&to=YYYY-MM-DD (양 끝 포함)
 *   searchTransactions      GET    /transactions/search?from=&to=&sort=&page=&limit=
 *                                  [&q=][&type=][&kind=][&categoryIds=a,b]
 *   fetchMonthSummary       GET    /summary/monthly?month=YYYY-MM
 *                                  [&includeRecurringExpense=false][&includeRecurringIncome=false]
 *   createTransaction       POST   /transactions
 *   updateTransaction       PATCH  /transactions/:id
 *   removeTransaction       DELETE /transactions/:id
 *
 * 목록과 요약에는 반복 규칙의 예정 항목(isRecurring, isUpcoming)이 함께 온다.
 * 목록은 늘 모든 항목(예정·고정 포함)을 받아 화면이 합계에서 뺄 항목을 흐리게 그리고,
 * 요약만 '고정 지출/수입 포함'을 끄면 includeRecurringExpense/Income=false로 받는다.
 */

// ── 목업 저장소 ──
function byDate(a: Transaction, b: Transaction) {
  return a.date.localeCompare(b.date);
}

/**
 * 저장한 내역 + 반복 규칙 예정 항목. 서버와 같이 저장·건너뛴 달은 예정 항목을 만들지 않는다.
 * filters가 있으면 서버와 같이 그 유형의 반복 항목(예정·저장된 발생분)을 날짜와 관계없이 뺀다.
 */
function mockRange(from: string, to: string, filters?: RecurringFilters) {
  const store = getMockTransactions();
  const excluded = new Set(getMockSkips());
  for (const transaction of store) {
    if (transaction.recurringRuleId && transaction.recurringMonth) {
      excluded.add(
        occurrenceKey(transaction.recurringRuleId, transaction.recurringMonth),
      );
    }
  }
  const projected = projectOccurrences(
    getMockRules(),
    { from, to, today: getToday() },
    excluded,
  );

  return [
    ...store.filter(
      (transaction) => transaction.date >= from && transaction.date <= to,
    ),
    ...projected,
  ]
    .filter(
      (transaction) => !filters || !isExcludedByFilters(transaction, filters),
    )
    .map(resolveCategory)
    .sort(byDate);
}

function assertSaved(id: string, action: string) {
  if (isVirtualId(id)) {
    throw new Error(
      "정기 내역의 예정 항목은 '이번 달만 수정' 또는 '이번 달 건너뛰기'로 바꿔 주세요.",
    );
  }
  if (!getMockTransactions().some((transaction) => transaction.id === id)) {
    throw new Error(`${action}할 내역을 찾지 못했습니다.`);
  }
}

const mockRepository = {
  async fetchTransactionsInRange(from: string, to: string) {
    return mockRange(from, to);
  },
  async searchTransactions(
    params: SearchParams,
    page: number,
  ): Promise<SearchPage> {
    await wait();
    return searchTransactionList(
      mockRange(params.from, params.to),
      params,
      page,
    );
  },
  async fetchMonthSummary(month: string, filters: RecurringFilters) {
    // 서버와 같이, 저장된 예산 시작일로 정한 기간을 집계한다.
    const cycleStartDay = getMockCycleStartDay();
    const period = resolveBudgetPeriod(month, cycleStartDay);
    return summarizeTransactions(
      mockRange(period.from, period.to, filters),
      cycleStartDay,
      period,
      getMockCategoryOrder(),
    );
  },
  async createTransaction(input: TransactionInput) {
    await wait();
    assertMockCategory(input.categoryId, input.type);
    const created = resolveCategory({ ...input, id: nextMockId() });
    setMockTransactions([...getMockTransactions(), created]);
    return created;
  },
  async updateTransaction(id: string, input: TransactionInput) {
    await wait();
    assertSaved(id, "수정");
    const current = getMockTransactions().find(
      (transaction) => transaction.id === id,
    );
    // 서버와 같이, 할부 회차 내역은 수입으로 바꿀 수 없다(400).
    if (current?.installmentPlanId && input.type !== "expense") {
      throw new Error("할부 회차 내역은 수입으로 바꿀 수 없습니다.");
    }
    assertMockCategory(input.categoryId, input.type);
    // 저장된 반복 발생분은 규칙 연결을, 할부 회차 내역은 회차 정보를 유지한다.
    const updated: Transaction = resolveCategory({
      ...input,
      id,
      recurringRuleId: current?.recurringRuleId ?? null,
      recurringMonth: current?.recurringMonth ?? null,
      installmentPlanId: current?.installmentPlanId ?? null,
      installmentIndex: current?.installmentIndex ?? null,
      installmentEndIndex: current?.installmentEndIndex ?? null,
      installmentTotalMonths: current?.installmentTotalMonths ?? null,
      isPrepaid: current?.isPrepaid ?? false,
    });
    setMockTransactions(
      getMockTransactions().map((transaction) =>
        transaction.id === id ? updated : transaction,
      ),
    );
    return updated;
  },
  async removeTransaction(id: string) {
    await wait();
    assertSaved(id, "삭제");
    const target = getMockTransactions().find(
      (transaction) => transaction.id === id,
    );
    // 서버와 같이, 저장된 반복 발생분을 지우면 그 달은 건너뛴 것으로 남긴다.
    if (target?.recurringRuleId && target.recurringMonth) {
      addMockSkip(target.recurringRuleId, target.recurringMonth);
    }
    setMockTransactions(
      getMockTransactions().filter((transaction) => transaction.id !== id),
    );
  },
};

// ── NestJS API ──
const apiRepository = {
  async fetchTransactionsInRange(from: string, to: string) {
    const params = new URLSearchParams({ from, to });
    const rows = await apiRequest<ServerTransaction[]>(
      `/transactions?${params.toString()}`,
      { auth: true },
    );
    return toTransactions(rows);
  },
  async searchTransactions(
    params: SearchParams,
    page: number,
  ): Promise<SearchPage> {
    const query = new URLSearchParams({
      from: params.from,
      to: params.to,
      sort: params.sort,
      page: String(page),
      limit: String(SEARCH_PAGE_SIZE),
    });
    if (params.q) query.set("q", params.q);
    if (params.type) query.set("type", params.type);
    if (params.kind) query.set("kind", params.kind);
    if (params.categoryIds.length > 0)
      query.set("categoryIds", params.categoryIds.join(","));
    const result = await apiRequest<ServerSearchResult>(
      `/transactions/search?${query.toString()}`,
      { auth: true },
    );
    // 목록(toTransactions)과 달리 서버가 정한 정렬 순서를 그대로 쓴다.
    return { ...result, items: result.items.map(toTransaction) };
  },
  async fetchMonthSummary(month: string, filters: RecurringFilters) {
    const params = new URLSearchParams({ month });
    if (!filters.includeRecurringExpense)
      params.set("includeRecurringExpense", "false");
    if (!filters.includeRecurringIncome)
      params.set("includeRecurringIncome", "false");
    const summary = await apiRequest<ServerMonthlySummary>(
      `/summary/monthly?${params.toString()}`,
      { auth: true },
    );
    return toMonthSummary(summary);
  },
  async createTransaction(input: TransactionInput) {
    const created = await apiRequest<ServerTransaction>("/transactions", {
      method: "POST",
      body: toServerInput(input),
      auth: true,
    });
    return toTransaction(created);
  },
  async updateTransaction(id: string, input: TransactionInput) {
    const updated = await apiRequest<ServerTransaction>(
      `/transactions/${encodeURIComponent(id)}`,
      { method: "PATCH", body: toServerInput(input), auth: true },
    );
    return toTransaction(updated);
  },
  async removeTransaction(id: string) {
    await apiRequest<void>(`/transactions/${encodeURIComponent(id)}`, {
      method: "DELETE",
      auth: true,
    });
  },
};

/** 체험 모드는 실행 중에 바뀌므로 부를 때마다 고른다. */
function getRepository() {
  return shouldUseMock() ? mockRepository : apiRepository;
}

export function fetchTransactionsInRange(
  from: string,
  to: string,
): Promise<Transaction[]> {
  return getRepository().fetchTransactionsInRange(from, to);
}

/** 조건에 맞는 거래 한 페이지(1부터)와 전체 기준 건수·합계 */
export function searchTransactions(
  params: SearchParams,
  page: number,
): Promise<SearchPage> {
  return getRepository().searchTransactions(params, page);
}

/** filters가 false인 유형의 반복 항목(날짜 무관)을 합계에서 뺀 요약 */
export function fetchMonthSummary(
  month: string,
  filters: RecurringFilters,
): Promise<MonthSummaryModel> {
  return getRepository().fetchMonthSummary(month, filters);
}

export function createTransaction(
  input: TransactionInput,
): Promise<Transaction> {
  return getRepository().createTransaction(input);
}

export function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<Transaction> {
  return getRepository().updateTransaction(id, input);
}

export function removeTransaction(id: string): Promise<void> {
  return getRepository().removeTransaction(id);
}
