import { mockTransactions } from "./mockData";
import type { Transaction } from "./types";

/**
 * 월별 거래 내역 조회.
 * 지금은 목업을 반환한다. NestJS API가 준비되면 이 함수 본문만
 * `GET /transactions?month=YYYY-MM` 호출로 바꾸면 된다.
 */
export async function fetchMonthTransactions(
  month: string,
): Promise<Transaction[]> {
  return mockTransactions
    .filter((transaction) => transaction.date.startsWith(`${month}-`))
    .sort((a, b) => a.date.localeCompare(b.date));
}
