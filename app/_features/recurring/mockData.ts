import { ExpenseCategory, IncomeCategory } from "../../_constants/categories";
import type { RecurringRule } from "./types";

/**
 * 목업 반복 규칙. 2026-11부터 매달.
 * 31일 규칙은 30일까지인 달과 2월에 말일로 당겨지는 예시다.
 */
export const mockRecurringRules: RecurringRule[] = [
  {
    id: "rule-salary",
    type: "income",
    category: IncomeCategory.SALARY,
    amount: 1_200_000,
    memo: "월급",
    dayOfMonth: 10,
    startMonth: "2026-11",
    endMonth: null,
    isActive: true,
  },
  {
    id: "rule-internet",
    type: "expense",
    category: ExpenseCategory.SUBSCRIPTION,
    amount: 43_000,
    memo: "인터넷 요금",
    dayOfMonth: 21,
    startMonth: "2026-11",
    endMonth: null,
    isActive: true,
  },
  {
    id: "rule-insurance",
    type: "expense",
    category: ExpenseCategory.MEDICAL,
    amount: 32_000,
    memo: "실손 보험료",
    dayOfMonth: 31,
    startMonth: "2026-11",
    endMonth: null,
    isActive: true,
  },
];
