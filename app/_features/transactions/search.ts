/*
 * 거래 내역 검색(GET /api/transactions/search)의 조건·결과 모델과 순수 함수.
 * 목업 모드도 서버(account-book-server src/transactions/transaction-search.ts)와 같은 규칙을 쓴다.
 */
import { type BudgetPeriod, periodLength } from "../budgets/period";
import { addMonths, toMonthKey } from "../../_lib/date";
import type { Transaction, TransactionType } from "./types";

/** 서버 상한과 같다(양 끝 포함 일수, 검색어 길이). */
export const SEARCH_RANGE_MAX_DAYS = 732;
export const SEARCH_Q_MAX_LENGTH = 100;
/** 한 번에 받는 항목 수 */
export const SEARCH_PAGE_SIZE = 50;

/** single: 정기도 할부도 아닌 내역, recurring: 정기(예정 + 수정해 저장한 회차), installment: 할부 회차 */
export type SearchKind = "single" | "recurring" | "installment";
export type SearchSort =
  "date_desc" | "date_asc" | "amount_desc" | "amount_asc";

export type SearchParams = {
  /** YYYY-MM-DD, 양 끝 포함 */
  from: string;
  to: string;
  /** 메모 부분 일치. 빈 값이면 조건 없음 */
  q: string;
  /** null이면 전체 */
  type: TransactionType | null;
  kind: SearchKind | null;
  /** 비어 있으면 전체. 하나라도 같으면 일치 */
  categoryIds: string[];
  sort: SearchSort;
};

/** 현재 페이지가 아니라 조건에 일치하는 전체 항목 기준 */
export type SearchSummary = {
  expense: number;
  income: number;
  balance: number;
  expenseCount: number;
  incomeCount: number;
};

export type SearchPage = {
  items: Transaction[];
  page: number;
  totalCount: number;
  hasMore: boolean;
  summary: SearchSummary;
};

// ── 기간 ──
export type PeriodPreset = "month" | "quarter" | "year" | "custom";

function monthEnd(month: string) {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7));
  return new Date(Date.UTC(year, monthIndex, 0)).toISOString().slice(0, 10);
}

/** 프리셋의 날짜 범위. 모두 달력 기준이고, 이번 달(올해)의 남은 날까지 넣어 예정 항목도 보인다. */
export function resolvePresetRange(
  preset: Exclude<PeriodPreset, "custom">,
  today: string,
): BudgetPeriod {
  const month = toMonthKey(today);
  const year = today.slice(0, 4);
  if (preset === "year") return { from: `${year}-01-01`, to: `${year}-12-31` };
  const first = preset === "quarter" ? addMonths(month, -2) : month;
  return { from: `${first}-01`, to: monthEnd(month) };
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** 서버가 400으로 막는 기간이면 안내 문구, 괜찮으면 undefined */
export function validateSearchRange(range: BudgetPeriod): string | undefined {
  if (!DATE_PATTERN.test(range.from) || !DATE_PATTERN.test(range.to))
    return "시작일과 종료일을 모두 골라 주세요.";
  if (range.from > range.to) return "시작일은 종료일보다 늦을 수 없어요.";
  if (periodLength(range) > SEARCH_RANGE_MAX_DAYS)
    return `기간은 최대 ${SEARCH_RANGE_MAX_DAYS}일(약 2년)까지 고를 수 있어요.`;
  return undefined;
}

// ── 목업 검색 ──
/** 모든 항목은 셋 중 정확히 하나다. */
function kindOf(transaction: Transaction): SearchKind {
  if (transaction.installmentPlanId) return "installment";
  return transaction.recurringRuleId ? "recurring" : "single";
}

function compareText(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** 값이 같으면 amount_*는 날짜, 그다음 id를 같은 방향으로 비교한다(페이지 사이 중복·누락 방지). */
function compareSearchOrder(sort: SearchSort) {
  const byAmount = sort === "amount_desc" || sort === "amount_asc";
  const direction = sort === "date_desc" || sort === "amount_desc" ? -1 : 1;
  return (a: Transaction, b: Transaction) =>
    direction *
    ((byAmount ? a.amount - b.amount : 0) ||
      compareText(a.date, b.date) ||
      compareText(a.id, b.id));
}

function summarize(items: readonly Transaction[]): SearchSummary {
  const summary: SearchSummary = {
    expense: 0,
    income: 0,
    balance: 0,
    expenseCount: 0,
    incomeCount: 0,
  };
  for (const { type, amount } of items) {
    summary[type] += amount;
    summary[`${type}Count`] += 1;
  }
  summary.balance = summary.income - summary.expense;
  return summary;
}

/** 기간 안의 항목(예정 포함)을 조건으로 거르고 정렬해 한 페이지를 자른다. */
export function searchTransactionList(
  transactions: readonly Transaction[],
  params: SearchParams,
  page: number,
): SearchPage {
  // 정규식이나 LIKE가 아니라 문자열 포함 비교라서 %와 _도 글자 그대로 찾는다.
  const needle = params.q.trim().toLowerCase();
  const matched = transactions
    .filter(
      (item) =>
        (params.type === null || item.type === params.type) &&
        (params.kind === null || kindOf(item) === params.kind) &&
        (params.categoryIds.length === 0 ||
          params.categoryIds.includes(item.categoryId)) &&
        item.memo.toLowerCase().includes(needle),
    )
    .sort(compareSearchOrder(params.sort));
  const offset = (page - 1) * SEARCH_PAGE_SIZE;
  return {
    items: matched.slice(offset, offset + SEARCH_PAGE_SIZE),
    page,
    totalCount: matched.length,
    hasMore: offset + SEARCH_PAGE_SIZE < matched.length,
    summary: summarize(matched),
  };
}
