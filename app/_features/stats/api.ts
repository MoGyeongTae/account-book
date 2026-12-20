import { apiRequest } from "../../_lib/apiClient";
import { shouldUseMock } from "../auth/demoMode";
import { addMonths } from "../../_lib/date";
import { fetchBudget } from "../budgets/api";
import { getMockCycleStartDay } from "../budgets/mockStore";
import type { BudgetPeriod } from "../budgets/period";
import type { RecurringFilters } from "../recurring/filters";
import {
  type ServerMonthlySummary,
  toExpenseByCategory,
} from "../transactions/adapters";
import { fetchMonthSummary } from "../transactions/api";
import type {
  SummaryTrend,
  TrendExtreme,
  TrendMonth,
  TrendStats,
} from "./types";

/*
 * 월별 추이(통계 화면).
 * NEXT_PUBLIC_API_BASE_URL이 있으면 NestJS API를, 없거나 체험 중이면 목업을 쓴다.
 *
 *   fetchSummaryTrend  GET /summary/trend?month=YYYY-MM&months=2..12
 *                          [&includeRecurringExpense=false][&includeRecurringIncome=false]
 *
 * 목업은 달마다 홈과 같은 월 요약(fetchMonthSummary)과 예산(fetchBudget)을 불러 모은다.
 * 그래서 목업에서도 통계 숫자가 홈 화면 숫자와 같다. stats는 서버와 같은 규칙으로 계산한다.
 */

type ServerTrendExtreme = { month: string; expenseTotal: number };

type ServerSummaryTrend = {
  endMonth: string;
  months: number;
  cycleStartDay: number;
  items: {
    month: string;
    period: BudgetPeriod;
    incomeTotal: number;
    expenseTotal: number;
    balance: number;
    budgetAmount: number | null;
    byCategory: ServerMonthlySummary["byCategory"];
  }[];
  stats: {
    averageExpense: number;
    maxExpenseMonth: ServerTrendExtreme | null;
    minExpenseMonth: ServerTrendExtreme | null;
    budgetTrackedMonths: number;
    budgetAchievedMonths: number;
  };
};

function toExtreme(raw: ServerTrendExtreme | null): TrendExtreme | null {
  return raw ? { month: raw.month, expense: Number(raw.expenseTotal) } : null;
}

function toSummaryTrend(raw: ServerSummaryTrend): SummaryTrend {
  return {
    endMonth: raw.endMonth,
    months: raw.months,
    cycleStartDay: raw.cycleStartDay,
    items: raw.items.map((item) => {
      const expense = Number(item.expenseTotal);
      return {
        month: item.month,
        period: {
          from: item.period.from.slice(0, 10),
          to: item.period.to.slice(0, 10),
        },
        income: Number(item.incomeTotal),
        expense,
        balance: Number(item.balance),
        budgetAmount:
          item.budgetAmount === null ? null : Number(item.budgetAmount),
        expenseByCategory: toExpenseByCategory(item.byCategory, expense),
      };
    }),
    stats: {
      averageExpense: Number(raw.stats.averageExpense),
      maxExpenseMonth: toExtreme(raw.stats.maxExpenseMonth),
      minExpenseMonth: toExtreme(raw.stats.minExpenseMonth),
      budgetTrackedMonths: raw.stats.budgetTrackedMonths,
      budgetAchievedMonths: raw.stats.budgetAchievedMonths,
    },
  };
}

/** 서버 stats와 같은 규칙. 최대/최소가 같은 달이 여럿이면 최근 달. */
function computeTrendStats(items: TrendMonth[]): TrendStats {
  let maxExpenseMonth: TrendExtreme | null = null;
  let minExpenseMonth: TrendExtreme | null = null;
  let total = 0;
  let budgetTrackedMonths = 0;
  let budgetAchievedMonths = 0;

  for (const item of items) {
    total += item.expense;
    if (item.expense > 0) {
      if (!maxExpenseMonth || item.expense >= maxExpenseMonth.expense) {
        maxExpenseMonth = { month: item.month, expense: item.expense };
      }
      if (!minExpenseMonth || item.expense <= minExpenseMonth.expense) {
        minExpenseMonth = { month: item.month, expense: item.expense };
      }
    }
    if (item.budgetAmount !== null) {
      budgetTrackedMonths += 1;
      if (item.expense <= item.budgetAmount) budgetAchievedMonths += 1;
    }
  }

  return {
    averageExpense: items.length > 0 ? Math.round(total / items.length) : 0,
    maxExpenseMonth,
    minExpenseMonth,
    budgetTrackedMonths,
    budgetAchievedMonths,
  };
}

/** endMonth로 끝나는 months개 달, 오래된 달부터 */
function trendMonthKeys(endMonth: string, months: number) {
  return Array.from({ length: months }, (_, index) =>
    addMonths(endMonth, index - months + 1),
  );
}

async function fetchMockTrend(
  endMonth: string,
  months: number,
  filters: RecurringFilters,
): Promise<SummaryTrend> {
  const items = await Promise.all(
    trendMonthKeys(endMonth, months).map(async (month) => {
      const [summary, budget] = await Promise.all([
        fetchMonthSummary(month, filters),
        fetchBudget(month),
      ]);
      return {
        month,
        period: summary.period,
        income: summary.income,
        expense: summary.expense,
        balance: summary.balance,
        budgetAmount: budget.amount,
        expenseByCategory: summary.expenseByCategory,
      } satisfies TrendMonth;
    }),
  );
  return {
    endMonth,
    months,
    cycleStartDay: getMockCycleStartDay(),
    items,
    stats: computeTrendStats(items),
  };
}

async function fetchApiTrend(
  endMonth: string,
  months: number,
  filters: RecurringFilters,
): Promise<SummaryTrend> {
  const params = new URLSearchParams({
    month: endMonth,
    months: String(months),
  });
  if (!filters.includeRecurringExpense)
    params.set("includeRecurringExpense", "false");
  if (!filters.includeRecurringIncome)
    params.set("includeRecurringIncome", "false");
  const raw = await apiRequest<ServerSummaryTrend>(
    `/summary/trend?${params.toString()}`,
    { auth: true },
  );
  return toSummaryTrend(raw);
}

const mockRepository = { fetchSummaryTrend: fetchMockTrend };
const apiRepository = { fetchSummaryTrend: fetchApiTrend };

/** 체험 모드는 실행 중에 바뀌므로 부를 때마다 고른다. */
function getRepository() {
  return shouldUseMock() ? mockRepository : apiRepository;
}

/** endMonth로 끝나는 months개 예산 월의 합계·예산·카테고리 */
export function fetchSummaryTrend(
  endMonth: string,
  months: number,
  filters: RecurringFilters,
): Promise<SummaryTrend> {
  return getRepository().fetchSummaryTrend(endMonth, months, filters);
}
