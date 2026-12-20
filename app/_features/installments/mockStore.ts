import { type MockInstallmentPlan, mockInstallmentPlans } from "./mockData";

const initialPlans = () => mockInstallmentPlans.map((plan) => ({ ...plan }));

/** 목업 모드의 할부 계획. 회차 내역은 거래 목업 저장소에 있다. 새로고침하면 초기값으로 돌아간다. */
let plans: MockInstallmentPlan[] = initialPlans();

export function getMockPlans(): readonly MockInstallmentPlan[] {
  return plans;
}

export function setMockPlans(next: MockInstallmentPlan[]) {
  plans = next;
}

export function resetMockPlans() {
  plans = initialPlans();
}
