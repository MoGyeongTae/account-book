import { apiRequest, isApiEnabled } from "../../_lib/apiClient";
import { getMockCycleStartDay } from "../budgets/mockSettings";
import { resolveBudgetPeriod } from "../budgets/period";
import {
  type MonthSummaryModel,
  type ServerMonthlySummary,
  type ServerTransaction,
  summarizeTransactions,
  toMonthSummary,
  toServerInput,
  toTransaction,
  toTransactions,
} from "./adapters";
import { mockTransactions } from "./mockData";
import type { Transaction, TransactionInput } from "./types";

/*
 * 거래 내역 저장소.
 * NEXT_PUBLIC_API_BASE_URL이 있으면 NestJS API를, 없으면 메모리 목업을 쓴다.
 * 호출부(queries.ts)는 어느 쪽인지 모른다.
 *
 *   fetchTransactionsInRange GET   /transactions?from=YYYY-MM-DD&to=YYYY-MM-DD (양 끝 포함)
 *   fetchMonthSummary       GET    /summary/monthly?month=YYYY-MM (예산 월 기간으로 집계)
 *   createTransaction       POST   /transactions
 *   updateTransaction       PATCH  /transactions/:id
 *   removeTransaction       DELETE /transactions/:id
 */

// ── 목업 저장소 ──
// 모듈 메모리에만 있어서 새로고침하면 초기 목업으로 돌아간다.
let store: Transaction[] = [...mockTransactions];
let sequence = 0;

/** 네트워크 지연 흉내. 로딩 상태가 실제처럼 보이게 한다. */
const MOCK_LATENCY_MS = 180;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function byDate(a: Transaction, b: Transaction) {
  return a.date.localeCompare(b.date);
}

function mockRange(from: string, to: string) {
  return store
    .filter((transaction) => transaction.date >= from && transaction.date <= to)
    .sort(byDate);
}

const mockRepository = {
  async fetchTransactionsInRange(from: string, to: string) {
    return mockRange(from, to);
  },
  async fetchMonthSummary(month: string) {
    // 서버와 같이, 저장된 예산 시작일로 정한 기간을 집계한다.
    const cycleStartDay = getMockCycleStartDay();
    const period = resolveBudgetPeriod(month, cycleStartDay);
    return summarizeTransactions(
      mockRange(period.from, period.to),
      cycleStartDay,
      period,
    );
  },
  async createTransaction(input: TransactionInput) {
    await wait(MOCK_LATENCY_MS);
    sequence += 1;
    const created = {
      ...input,
      id: `local-${Date.now().toString(36)}-${sequence}`,
    } as Transaction;
    store = [...store, created];
    return created;
  },
  async updateTransaction(id: string, input: TransactionInput) {
    await wait(MOCK_LATENCY_MS);
    if (!store.some((transaction) => transaction.id === id)) {
      throw new Error("수정할 내역을 찾지 못했습니다.");
    }
    const updated = { ...input, id } as Transaction;
    store = store.map((transaction) =>
      transaction.id === id ? updated : transaction,
    );
    return updated;
  },
  async removeTransaction(id: string) {
    await wait(MOCK_LATENCY_MS);
    if (!store.some((transaction) => transaction.id === id)) {
      throw new Error("삭제할 내역을 찾지 못했습니다.");
    }
    store = store.filter((transaction) => transaction.id !== id);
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
  async fetchMonthSummary(month: string) {
    const summary = await apiRequest<ServerMonthlySummary>(
      `/summary/monthly?month=${encodeURIComponent(month)}`,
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

const repository = isApiEnabled ? apiRepository : mockRepository;

export function fetchTransactionsInRange(
  from: string,
  to: string,
): Promise<Transaction[]> {
  return repository.fetchTransactionsInRange(from, to);
}

export function fetchMonthSummary(month: string): Promise<MonthSummaryModel> {
  return repository.fetchMonthSummary(month);
}

export function createTransaction(
  input: TransactionInput,
): Promise<Transaction> {
  return repository.createTransaction(input);
}

export function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<Transaction> {
  return repository.updateTransaction(id, input);
}

export function removeTransaction(id: string): Promise<void> {
  return repository.removeTransaction(id);
}
