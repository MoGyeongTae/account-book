import { mockTransactions } from "./mockData";
import type { Transaction, TransactionInput } from "./types";

/*
 * 거래 내역 저장소 인터페이스.
 * 지금은 메모리 목업 저장소를 쓴다. NestJS API가 준비되면 각 함수 본문만
 * 아래 엔드포인트 호출로 바꾸면 되고, 호출부(queries.ts)는 그대로 둔다.
 *
 *   fetchMonthTransactions  GET    /transactions?month=YYYY-MM
 *   createTransaction       POST   /transactions
 *   updateTransaction       PATCH  /transactions/:id
 *   removeTransaction       DELETE /transactions/:id
 */

// 목업 저장소. 모듈 메모리에만 있어서 새로고침하면 초기 목업으로 돌아간다.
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

export async function fetchMonthTransactions(
  month: string,
): Promise<Transaction[]> {
  return store
    .filter((transaction) => transaction.date.startsWith(`${month}-`))
    .sort(byDate);
}

export async function createTransaction(
  input: TransactionInput,
): Promise<Transaction> {
  await wait(MOCK_LATENCY_MS);
  sequence += 1;
  const created = {
    ...input,
    id: `local-${Date.now().toString(36)}-${sequence}`,
  } as Transaction;
  store = [...store, created];
  return created;
}

export async function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<Transaction> {
  await wait(MOCK_LATENCY_MS);
  if (!store.some((transaction) => transaction.id === id)) {
    throw new Error("수정할 내역을 찾지 못했습니다.");
  }
  const updated = { ...input, id } as Transaction;
  store = store.map((transaction) =>
    transaction.id === id ? updated : transaction,
  );
  return updated;
}

export async function removeTransaction(id: string): Promise<void> {
  await wait(MOCK_LATENCY_MS);
  if (!store.some((transaction) => transaction.id === id)) {
    throw new Error("삭제할 내역을 찾지 못했습니다.");
  }
  store = store.filter((transaction) => transaction.id !== id);
}
