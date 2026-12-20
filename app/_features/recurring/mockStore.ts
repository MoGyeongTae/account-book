import { mockRecurringRules } from "./mockData";
import { occurrenceKey } from "./projection";
import type { RecurringRule } from "./types";

const initialRules = () => mockRecurringRules.map((rule) => ({ ...rule }));

/*
 * 목업 모드의 반복 규칙과 건너뛴 달. 모듈 메모리에만 있다.
 * 거래 목업(transactions/api.ts)이 예정 항목을 계산할 때도 읽는다.
 */
let rules: RecurringRule[] = initialRules();
/** occurrenceKey(ruleId, month) */
let skips = new Set<string>();

export function getMockRules(): readonly RecurringRule[] {
  return rules;
}

export function setMockRules(next: RecurringRule[]) {
  rules = next;
}

export function resetMockRecurring() {
  rules = initialRules();
  skips = new Set();
}

export function getMockSkips(): ReadonlySet<string> {
  return skips;
}

export function addMockSkip(ruleId: string, month: string) {
  skips = new Set(skips).add(occurrenceKey(ruleId, month));
}

export function removeMockSkip(ruleId: string, month: string) {
  const next = new Set(skips);
  next.delete(occurrenceKey(ruleId, month));
  skips = next;
}

/** 규칙을 지우면 그 규칙의 건너뛰기 기록도 사라진다. */
export function removeMockSkipsOf(ruleId: string) {
  skips = new Set([...skips].filter((key) => !key.startsWith(`${ruleId}:`)));
}
