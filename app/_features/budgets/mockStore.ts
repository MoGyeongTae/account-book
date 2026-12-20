import { mockBudgetRecords } from "./mockData";
import { DEFAULT_CYCLE_START_DAY } from "./period";

/*
 * 목업 모드의 예산 기록과 예산 시작일. 모듈 메모리에만 있어서 새로고침하면 초기값으로 돌아간다.
 * 시작일은 예산(budgets/api.ts)과 월 요약(transactions/api.ts) 목업이 같은 값을 쓴다.
 */
const initialRecords = () =>
  new Map<string, number | null>(Object.entries(mockBudgetRecords));

let records = initialRecords();
let cycleStartDay = DEFAULT_CYCLE_START_DAY;

/** 달(YYYY-MM) → 금액. null이면 그 달부터 해제 */
export function getMockBudgets(): ReadonlyMap<string, number | null> {
  return records;
}

export function setMockBudgets(next: Map<string, number | null>) {
  records = next;
}

export function getMockCycleStartDay() {
  return cycleStartDay;
}

export function setMockCycleStartDay(value: number) {
  cycleStartDay = value;
}

export function resetMockBudgets() {
  records = initialRecords();
  cycleStartDay = DEFAULT_CYCLE_START_DAY;
}
