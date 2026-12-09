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
    <div className="grid h-[calc(100dvh-3.5rem)] min-h-[640px] grid-cols-[minmax(0,1fr)_300px]">
      <main className="flex min-h-0 min-w-0 flex-col border-r border-line">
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
        className="flex min-h-0 flex-col"
      >
        <DayInspector date={selectedDate} transactions={transactions} />
        <CategoryBreakdown month={viewMonth} transactions={transactions} />
      </aside>
      <TransactionDrawer />
    </div>
  );
}
