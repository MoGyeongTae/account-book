import type { CategoryRef } from "../categories/types";
import type { BudgetPeriod } from "../budgets/period";
import {
  type CategoryShare,
  selectExpenseByCategory,
  selectMonthSummary,
} from "./selectors";
import type { SearchPage } from "./search";
import type { Transaction, TransactionInput, TransactionType } from "./types";

/*
 * 서버 응답 ↔ 프론트 UI 모델 어댑터. 서버와 화면 사이의 차이는 이 파일에서만 맞춘다.
 *
 * 서버(account-book-server)
 *   - Transaction: { id, type: "income" | "expense", date: "YYYY-MM-DD",
 *                    categoryId, category: { id, name, color }, amount, memo,
 *                    isRecurring, recurringRuleId, recurringMonth, isUpcoming,
 *                    installmentPlanId, installmentIndex, installmentEndIndex,
 *                    installmentTotalMonths, isPrepaid }
 *     할부 회차 내역은 반복 항목이 아니라서 '고정 지출 포함'을 꺼도 늘 합계에 들어간다.
 *     반복 규칙의 예정 항목은 id가 "recurring:<ruleId>:<YYYY-MM>"이고 DB에 없다.
 *     목록은 날짜 내림차순, 같은 날짜는 최근에 만든 것이 먼저다.
 *   - 월별 요약: { month, incomeTotal, expenseTotal, balance,
 *                 byCategory: [{ type, categoryId, categoryName, categoryColor, total }],
 *                 byDate: [{ date, income, expense }],
 *                 cycleStartDay, period: { from, to } }
 *     합계는 예산 시작일로 정한 예산 월 기간(period)으로 집계한다.
 *     byCategory는 type 안에서 합계 내림차순, 같으면 카테고리 순서(sortOrder)다.
 * 프론트
 *   - 목록은 날짜 오름차순, 같은 날짜는 먼저 만든 것이 위(목업과 같은 순서).
 *   - 요약은 MonthSummaryModel(income/expense/balance, 카테고리 id/label/color/amount/ratio, 예산 기간).
 */

export type ServerTransaction = {
  id: string;
  type: TransactionType;
  date: string;
  categoryId: string;
  category: CategoryRef;
  amount: number;
  memo: string | null;
  /** 반복 규칙에서 온 항목(예정 항목, 저장된 발생분) */
  isRecurring?: boolean;
  recurringRuleId?: string | null;
  recurringMonth?: string | null;
  /** 오늘 이후의 예정 항목 */
  isUpcoming?: boolean;
  /** 무이자 할부 회차 내역 정보(일반 내역·반복 항목은 null/false) */
  installmentPlanId?: string | null;
  installmentIndex?: number | null;
  installmentEndIndex?: number | null;
  installmentTotalMonths?: number | null;
  isPrepaid?: boolean;
};

/** GET /transactions/search 응답 */
export type ServerSearchResult = Omit<SearchPage, "items"> & {
  items: ServerTransaction[];
  limit: number;
};

export type ServerMonthlySummary = {
  month: string;
  incomeTotal: number;
  expenseTotal: number;
  balance: number;
  byCategory: {
    type: TransactionType;
    categoryId: string;
    categoryName: string;
    categoryColor: string;
    total: number;
  }[];
  byDate: { date: string; income: number; expense: number }[];
  cycleStartDay: number;
  period: BudgetPeriod;
};

/** 화면이 쓰는 월간 요약 모델. 목업과 실서버가 같은 모양을 낸다. */
export type MonthSummaryModel = {
  income: number;
  expense: number;
  balance: number;
  /** 지출 카테고리별 합계, 금액 내림차순 */
  expenseByCategory: CategoryShare[];
  /** 집계에 쓴 예산 시작일과 기간(양 끝 포함) */
  cycleStartDay: number;
  period: BudgetPeriod;
};

/** 서버 카테고리 요약. 혹시 빠져 있어도 화면이 깨지지 않게 id만으로 채운다. */
export function toCategoryRef(
  categoryId: string,
  raw: CategoryRef | null | undefined,
): CategoryRef {
  return {
    id: raw?.id ?? categoryId,
    name: raw?.name ?? "",
    color: raw?.color ?? "slate",
  };
}

export function toTransaction(raw: ServerTransaction): Transaction {
  return {
    id: raw.id,
    type: raw.type,
    date: raw.date.slice(0, 10),
    categoryId: raw.categoryId,
    category: toCategoryRef(raw.categoryId, raw.category),
    amount: Number(raw.amount),
    memo: raw.memo ?? "",
    // 규칙을 지워 일반 내역이 된 발생분은 isRecurring이 false이고 ruleId가 null이다.
    recurringRuleId: raw.isRecurring ? (raw.recurringRuleId ?? null) : null,
    recurringMonth: raw.isRecurring ? (raw.recurringMonth ?? null) : null,
    isUpcoming: raw.isUpcoming ?? false,
    installmentPlanId: raw.installmentPlanId ?? null,
    installmentIndex: raw.installmentIndex ?? null,
    installmentEndIndex: raw.installmentEndIndex ?? null,
    installmentTotalMonths: raw.installmentTotalMonths ?? null,
    isPrepaid: raw.isPrepaid ?? false,
  };
}

/** 서버 목록(최신 먼저)을 뒤집어 날짜 오름차순·같은 날은 먼저 만든 순으로 맞춘다. */
export function toTransactions(rows: ServerTransaction[]): Transaction[] {
  return rows.map(toTransaction).reverse();
}

/** POST/PATCH 본문. 서버 DTO가 받는 필드만 보낸다(그 밖의 필드는 400). */
export function toServerInput(input: TransactionInput) {
  return {
    type: input.type,
    date: input.date,
    categoryId: input.categoryId,
    amount: input.amount,
    memo: input.memo,
  };
}

/** 서버 byCategory에서 지출 카테고리만, 서버 순서(금액 내림차순, 같으면 카테고리 순서) 그대로 (월별 요약·월별 추이 공통) */
export function toExpenseByCategory(
  byCategory: ServerMonthlySummary["byCategory"],
  expense: number,
): CategoryShare[] {
  return byCategory
    .filter((row) => row.type === "expense" && row.total > 0)
    .map((row) => ({
      categoryId: row.categoryId,
      label: row.categoryName,
      color: row.categoryColor,
      amount: Number(row.total),
      ratio: expense > 0 ? Number(row.total) / expense : 0,
    }));
}

export function toMonthSummary(raw: ServerMonthlySummary): MonthSummaryModel {
  const expense = Number(raw.expenseTotal);
  const expenseByCategory = toExpenseByCategory(raw.byCategory, expense);

  return {
    income: Number(raw.incomeTotal),
    expense,
    balance: Number(raw.balance),
    expenseByCategory,
    cycleStartDay: raw.cycleStartDay,
    period: {
      from: raw.period.from.slice(0, 10),
      to: raw.period.to.slice(0, 10),
    },
  };
}

/** 목업 모드: 기간 안의 거래 목록에서 같은 모델을 계산한다. categoryOrder는 카테고리 순서. */
export function summarizeTransactions(
  transactions: Transaction[],
  cycleStartDay: number,
  period: BudgetPeriod,
  categoryOrder: ReadonlyMap<string, number>,
): MonthSummaryModel {
  return {
    ...selectMonthSummary(transactions),
    expenseByCategory: selectExpenseByCategory(transactions, categoryOrder),
    cycleStartDay,
    period,
  };
}
