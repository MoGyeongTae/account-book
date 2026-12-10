"use client";

import { useMemo } from "react";
import { selectDailyTotals } from "../../_features/transactions/selectors";
import { useMonthTransactions } from "../../_features/transactions/queries";
import { useCalendarView } from "../../_stores";
import TransactionDrawer from "../transactions/TransactionDrawer";
import CategoryBreakdown from "./CategoryBreakdown";
import DayInspector from "./DayInspector";
import MonthCalendar from "./MonthCalendar";
import MonthSummary from "./MonthSummary";

export default function HomeWorkspace() {
  const { viewMonth, selectedDate, today } = useCalendarView();
  const { data: transactions = [] } = useMonthTransactions(viewMonth);
  const dailyTotals = useMemo(
    () => selectDailyTotals(transactions),
    [transactions],
  );

  return (
    // 모바일·태블릿(lg 미만): 요약 → 캘린더 → 선택일 내역 → 카테고리를 한 열로 쌓고 페이지가 스크롤된다.
    // 데스크톱: 화면 높이에 맞춘 2열 워크스페이스.
    <div className="flex flex-col lg:grid lg:h-[calc(100dvh-3.5rem)] lg:min-h-[640px] lg:grid-cols-[minmax(0,1fr)_300px]">
      <main className="flex min-h-0 min-w-0 flex-col lg:border-r lg:border-line">
        <MonthSummary transactions={transactions} />
        <MonthCalendar
          month={viewMonth}
          today={today}
          selectedDate={selectedDate}
          dailyTotals={dailyTotals}
        />
      </main>
      <aside
        aria-label="선택한 날짜와 카테고리"
        className="flex min-h-0 flex-col border-t border-line lg:border-t-0"
      >
        <DayInspector date={selectedDate} transactions={transactions} />
        <CategoryBreakdown month={viewMonth} transactions={transactions} />
      </aside>
      <TransactionDrawer />
    </div>
  );
}
