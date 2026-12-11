"use client";

import { useMemo } from "react";
import { useBudgetSettings } from "../../_features/budgets/queries";
import {
  useMonthSummary,
  useRangeTransactions,
} from "../../_features/transactions/queries";
import { selectDailyTotals } from "../../_features/transactions/selectors";
import { buildPeriodGrid } from "../../_lib/date";
import { useCalendarView } from "../../_stores";
import TransactionDrawer from "../transactions/TransactionDrawer";
import CategoryBreakdown from "./CategoryBreakdown";
import DayInspector from "./DayInspector";
import MonthCalendar from "./MonthCalendar";
import MonthSummary from "./MonthSummary";

function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex shrink-0 items-start justify-between gap-3 border-b border-line bg-danger/8 px-4 py-2.5 text-[13px] leading-5 text-danger md:px-6"
    >
      <p className="min-w-0 whitespace-pre-line">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
      >
        다시 시도
      </button>
    </div>
  );
}

export default function HomeWorkspace() {
  const {
    viewMonth,
    selectedDate,
    today,
    period,
    cycleStartDay,
    isCycleReady,
  } = useCalendarView();
  const settingsQuery = useBudgetSettings();

  // 예산 월 기간을 덮는 주 그리드. 내역은 그리드 전체(기간 ∪ 앞뒤 칸)를 한 번에 받아
  // 기간 밖 칸에도 금액을 보여 준다. 합계·예산·카테고리는 월 요약(기간 집계)을 쓴다.
  const { from: periodFrom, to: periodTo } = period;
  const grid = useMemo(
    () => buildPeriodGrid({ from: periodFrom, to: periodTo }),
    [periodFrom, periodTo],
  );
  const transactionsQuery = useRangeTransactions(grid, isCycleReady);
  const summaryQuery = useMonthSummary(viewMonth, isCycleReady);

  const transactions = transactionsQuery.data;
  const summary = summaryQuery.data;
  const dailyTotals = useMemo(
    () => transactions && Object.fromEntries(selectDailyTotals(transactions)),
    [transactions],
  );
  const isFetching =
    settingsQuery.isFetching ||
    transactionsQuery.isFetching ||
    summaryQuery.isFetching;
  const error =
    settingsQuery.error ?? transactionsQuery.error ?? summaryQuery.error;

  const retry = () => {
    if (settingsQuery.isError) settingsQuery.refetch();
    if (transactionsQuery.isError) transactionsQuery.refetch();
    if (summaryQuery.isError) summaryQuery.refetch();
  };

  return (
    // 모바일·태블릿(lg 미만): 요약 → 캘린더 → 선택일 내역 → 카테고리를 한 열로 쌓고 페이지가 스크롤된다.
    // 데스크톱: 화면 높이에 맞춘 2열 워크스페이스.
    <div
      aria-busy={isFetching}
      className="relative flex flex-col lg:grid lg:h-[calc(100dvh-3.5rem)] lg:min-h-[640px] lg:grid-cols-[minmax(0,1fr)_300px]"
    >
      {/* 월 이동·저장 뒤 다시 받는 동안 맨 위에 얇은 진행 표시 */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden transition-opacity duration-200 motion-reduce:transition-none ${
          isFetching ? "opacity-100" : "opacity-0"
        }`}
      >
        <span className="block h-full w-1/3 animate-[loading-bar_1.1s_ease-in-out_infinite] bg-fg/40 motion-reduce:animate-none" />
      </div>

      <main className="flex min-h-0 min-w-0 flex-col lg:border-r lg:border-line">
        {error && <LoadError message={error.message} onRetry={retry} />}
        <MonthSummary
          month={viewMonth}
          today={today}
          period={period}
          summary={summary}
        />
        <MonthCalendar
          month={viewMonth}
          grid={grid}
          today={today}
          selectedDate={selectedDate}
          dailyTotals={dailyTotals}
          showMonthStart={cycleStartDay > 1}
        />
      </main>
      <aside
        aria-label="선택한 날짜와 카테고리"
        className="flex min-h-0 flex-col border-t border-line lg:border-t-0"
      >
        <DayInspector date={selectedDate} transactions={transactions} />
        <CategoryBreakdown month={viewMonth} summary={summary} />
      </aside>
      <TransactionDrawer />
    </div>
  );
}
