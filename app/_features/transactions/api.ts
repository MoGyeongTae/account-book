import { apiRequest, isApiEnabled } from "../../_lib/apiClient";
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
 *   fetchMonthTransactions  GET    /transactions?month=YYYY-MM
 *   fetchMonthSummary       GET    /summary/monthly?month=YYYY-MM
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

function mockMonth(month: string) {
  return store
    .filter((transaction) => transaction.date.startsWith(`${month}-`))
    .sort(byDate);
}

const mockRepository = {
  async fetchMonthTransactions(month: string) {
    return mockMonth(month);
  },
  async fetchMonthSummary(month: string) {
    return summarizeTransactions(mockMonth(month));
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
  async fetchMonthTransactions(month: string) {
    const rows = await apiRequest<ServerTransaction[]>(
      `/transactions?month=${encodeURIComponent(month)}`,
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

export function fetchMonthTransactions(month: string): Promise<Transaction[]> {
  return repository.fetchMonthTransactions(month);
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
