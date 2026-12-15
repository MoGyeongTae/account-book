import { mockInstallmentTransactions } from "../installments/mockData";
import { mockTransactions } from "./mockData";
import type { Transaction } from "./types";

/*
 * 목업 모드의 거래 저장소. 모듈 메모리에만 있어서 새로고침하면 초기 목업으로 돌아간다.
 * 거래(transactions/api.ts)와 반복 규칙(recurring/api.ts) 목업이 함께 쓴다.
 * 한 달만 수정한 반복 규칙 발생분도 recurringRuleId/recurringMonth를 단 채 여기에 저장된다.
 * 무이자 할부 회차 내역도 installmentPlanId를 단 채 여기에 있다(installments/api.ts가 만들고 지운다).
 */
let store: Transaction[] = [
  ...mockTransactions,
  ...mockInstallmentTransactions,
];
let sequence = 0;

export function getMockTransactions(): readonly Transaction[] {
  return store;
}

export function setMockTransactions(next: Transaction[]) {
  store = next;
}

export function nextMockId() {
  sequence += 1;
  return `local-${Date.now().toString(36)}-${sequence}`;
}

/** 네트워크 지연 흉내. 로딩 상태가 실제처럼 보이게 한다. */
const MOCK_LATENCY_MS = 180;

export function wait(ms = MOCK_LATENCY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
