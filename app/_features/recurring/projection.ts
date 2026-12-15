/*
 * 반복 규칙 예정 항목 계산. 화면과 무관한 순수 함수만 둔다.
 * 서버(account-book-server src/recurring/recurring-projection.ts)와 같은 규칙이다.
 *
 *   - 비활성 규칙은 만들지 않는다.
 *   - 시작 월 ~ 종료 월(없으면 끝없음)의 각 달에 대해, 반복일(그 달에 없으면 말일) 날짜가
 *     범위 안이고 그 달을 저장(수정)하지도 건너뛰지도 않았으면 하나 만든다.
 *   - 날짜가 today보다 뒤면 isUpcoming. 오늘 날짜는 예정이 아니다.
 */
import type { Transaction } from "../transactions/types";
import type { RecurringRule } from "./types";

const VIRTUAL_ID_PREFIX = "recurring:";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** 그 달의 날 수 (month: YYYY-MM) */
export function daysInMonth(month: string) {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7));
  return new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();
}

/** 반복일을 그 달 날짜로. 31 → 4월 30일, 2월 28/29일 */
export function occurrenceDate(month: string, dayOfMonth: number) {
  return `${month}-${pad(Math.min(dayOfMonth, daysInMonth(month)))}`;
}

function nextMonth(month: string) {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7));
  return monthIndex === 12
    ? `${year + 1}-01`
    : `${year}-${pad(monthIndex + 1)}`;
}

/** from ~ to 달 목록 (양 끝 포함) */
function monthsBetween(from: string, to: string) {
  const months: string[] = [];
  for (let month = from; month <= to; month = nextMonth(month)) {
    months.push(month);
  }
  return months;
}

export function isMonthInRule(
  rule: Pick<RecurringRule, "startMonth" | "endMonth">,
  month: string,
) {
  return (
    month >= rule.startMonth &&
    (rule.endMonth === null || month <= rule.endMonth)
  );
}

export function occurrenceKey(ruleId: string, month: string) {
  return `${ruleId}:${month}`;
}

function virtualOccurrenceId(ruleId: string, month: string) {
  return `${VIRTUAL_ID_PREFIX}${ruleId}:${month}`;
}

export function isVirtualId(id: string) {
  return id.startsWith(VIRTUAL_ID_PREFIX);
}

/** from ~ to(YYYY-MM-DD, 양 끝 포함)에 들어오는 예정 항목. 날짜 오름차순, 같은 날은 규칙 순서. */
export function projectOccurrences(
  rules: readonly RecurringRule[],
  range: { from: string; to: string; today: string },
  excluded: ReadonlySet<string>,
): Transaction[] {
  const fromMonth = range.from.slice(0, 7);
  const toMonth = range.to.slice(0, 7);
  const occurrences: Transaction[] = [];

  for (const rule of rules) {
    if (!rule.isActive) continue;
    const first = rule.startMonth > fromMonth ? rule.startMonth : fromMonth;
    const last =
      rule.endMonth !== null && rule.endMonth < toMonth
        ? rule.endMonth
        : toMonth;

    for (const month of monthsBetween(first, last)) {
      const date = occurrenceDate(month, rule.dayOfMonth);
      if (date < range.from || date > range.to) continue;
      if (excluded.has(occurrenceKey(rule.id, month))) continue;
      occurrences.push({
        id: virtualOccurrenceId(rule.id, month),
        type: rule.type,
        categoryId: rule.categoryId,
        category: rule.category,
        amount: rule.amount,
        memo: rule.memo,
        date,
        recurringRuleId: rule.id,
        recurringMonth: month,
        isUpcoming: date > range.today,
      });
    }
  }

  return occurrences.sort((a, b) => a.date.localeCompare(b.date));
}

/** 활성 규칙의 한 달 합계 (시작/종료 월은 따지지 않는다. 서버와 같다) */
export function sumMonthlyTotals(rules: readonly RecurringRule[]) {
  let monthlyIncomeTotal = 0;
  let monthlyExpenseTotal = 0;
  for (const rule of rules) {
    if (!rule.isActive) continue;
    if (rule.type === "income") monthlyIncomeTotal += rule.amount;
    else monthlyExpenseTotal += rule.amount;
  }
  return { monthlyIncomeTotal, monthlyExpenseTotal };
}
