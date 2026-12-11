"use client";

import { useMemo } from "react";
import { useBudgetSettings } from "../../_features/budgets/queries";
import { useIncludeUpcoming } from "../../_features/recurring/useIncludeUpcoming";
import {
  useMonthSummary,
  useRangeTransactions,
} from "../../_features/transactions/queries";
import { selectDailyTotals } from "../../_features/transactions/selectors";
import { buildMonthGrid, unionRange } from "../../_lib/date";
import { useCalendarView } from "../../_stores";
import RecurringDrawer from "../recurring/RecurringDrawer";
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
  const { viewMonth, selectedDate, today, period, isCycleReady } =
    useCalendarView();
  const settingsQuery = useBudgetSettings();
  const includeUpcoming = useIncludeUpcoming();

  // 캘린더는 늘 달력의 달 그리드다. 합계·예산·카테고리는 그 달의 예산 기간(요약 응답)을 쓴다.
  // 내역은 그리드 범위와 예산 기간을 합친 범위를 한 번에 받아 어느 쪽도 빠지지 않게 한다.
  const grid = useMemo(() => buildMonthGrid(viewMonth), [viewMonth]);
  const range = unionRange(grid, period);
  const transactionsQuery = useRangeTransactions(range, isCycleReady);
  const summaryQuery = useMonthSummary(
    viewMonth,
    includeUpcoming,
    isCycleReady,
  );

  const transactions = transactionsQuery.data;
  const summary = summaryQuery.data;
  // 목록은 늘 예정 항목까지 받는다. '예정 포함'을 끄면 예정 항목은 캘린더 합계에서 빼고
  // 따로 모아 흐리게 보여 준다. 요약·예산·카테고리는 includeUpcoming=false 요약을 쓴다.
  const { dailyTotals, upcomingTotals } = useMemo(() => {
    if (!transactions)
      return { dailyTotals: undefined, upcomingTotals: undefined };
    if (includeUpcoming) {
      return {
        dailyTotals: Object.fromEntries(selectDailyTotals(transactions)),
        upcomingTotals: undefined,
      };
    }
    return {
      dailyTotals: Object.fromEntries(
        selectDailyTotals(transactions.filter((item) => !item.isUpcoming)),
      ),
      upcomingTotals: Object.fromEntries(
        selectDailyTotals(transactions.filter((item) => item.isUpcoming)),
      ),
    };
  }, [transactions, includeUpcoming]);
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
          upcomingTotals={upcomingTotals}
        />
      </main>
      <aside
        aria-label="선택한 날짜와 카테고리"
        className="flex min-h-0 flex-col border-t border-line lg:border-t-0"
      >
        <DayInspector
          date={selectedDate}
          transactions={transactions}
          includeUpcoming={includeUpcoming}
        />
        <CategoryBreakdown month={viewMonth} summary={summary} />
      </aside>
      <TransactionDrawer />
      <RecurringDrawer />
    </div>
  );
}
