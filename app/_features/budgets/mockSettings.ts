import { DEFAULT_CYCLE_START_DAY } from "./period";

/*
 * 목업 모드의 예산 시작일. 모듈 메모리에만 있어서 새로고침하면 1일로 돌아간다.
 * 예산(budgets/api.ts)과 월 요약(transactions/api.ts) 목업이 같은 값을 쓴다.
 */
let cycleStartDay = DEFAULT_CYCLE_START_DAY;

export function getMockCycleStartDay() {
  return cycleStartDay;
}

export function setMockCycleStartDay(value: number) {
  cycleStartDay = value;
}
