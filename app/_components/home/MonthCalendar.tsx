"use client";

import { useMemo } from "react";
import type { Totals } from "../../_features/transactions/selectors";
import { isLargeExpense } from "../../_features/transactions/selectors";
import {
  buildMonthGrid,
  formatDayLong,
  formatMonthLabel,
  WEEKDAY_LABELS,
} from "../../_lib/date";
import {
  formatCompactNumber,
  formatNumber,
  formatWon,
} from "../../_lib/format";
import { useAppStore } from "../../_stores";

type MonthCalendarProps = {
  month: string;
  today: string;
  selectedDate: string;
  /** 날짜별 합계. undefined면 아직 불러오는 중 */
  dailyTotals: Record<string, Totals> | undefined;
};

function describeDay(date: string, totals: Totals | undefined) {
  const parts = [formatDayLong(date)];
  if (totals?.income) parts.push(`수입 ${formatWon(totals.income)}`);
  if (totals?.expense) parts.push(`지출 ${formatWon(totals.expense)}`);
  return parts.join(", ");
}

/** 좁은 화면(lg 미만)은 축약 표기, 넓은 화면은 전체 금액. */
function Amount({ value }: { value: number }) {
  return (
    <>
      <span className="lg:hidden">{formatCompactNumber(value)}</span>
      <span className="hidden lg:inline">{formatNumber(value)}</span>
    </>
  );
}

export default function MonthCalendar({
  month,
  today,
  selectedDate,
  dailyTotals,
}: MonthCalendarProps) {
  const setSelectedDate = useAppStore((state) => state.setSelectedDate);
  const weeks = useMemo(() => buildMonthGrid(month), [month]);

  return (
    <section
      aria-label={`${formatMonthLabel(month)} 달력`}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="grid shrink-0 grid-cols-7 border-b border-line">
        {WEEKDAY_LABELS.map((label, index) => (
          <div
            key={label}
            className={`py-2 text-center text-[12px] font-medium md:px-2 md:text-left lg:px-3 ${
              index === 0 ? "text-danger" : "text-fg-muted"
            }`}
          >
            {label}
          </div>
        ))}
      </div>

      <div
        className="grid min-h-0 flex-1 grid-cols-7 grid-rows-[repeat(var(--weeks),minmax(3.75rem,auto))] md:grid-rows-[repeat(var(--weeks),minmax(5.5rem,1fr))]"
        style={{ "--weeks": weeks.length } as React.CSSProperties}
      >
        {weeks.flat().map((cell) => {
          const totals = cell.inMonth ? dailyTotals?.[cell.date] : undefined;
          const isToday = cell.date === today;
          const isSelected = cell.date === selectedDate;
          const isSunday = cell.weekday === 0;
          const isLastColumn = cell.weekday === 6;

          const dayNumberColor = !cell.inMonth
            ? "text-fg-muted/60"
            : isSunday
              ? "text-danger"
              : "text-fg-secondary";

          return (
            <button
              key={cell.date}
              type="button"
              onClick={() => setSelectedDate(cell.date)}
              aria-pressed={isSelected}
              aria-current={isToday ? "date" : undefined}
              aria-label={describeDay(cell.date, totals)}
              className={`relative flex min-w-0 flex-col items-center justify-between gap-1 border-b border-line-subtle px-0.5 pt-1.5 pb-1.5 text-left md:items-stretch md:gap-0 md:px-2 md:pt-2.5 md:pb-2 lg:px-3 transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg ${
                isLastColumn ? "" : "border-r"
              } ${isSelected ? "bg-surface" : "hover:bg-surface-hover"}`}
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-0.5 bg-fg"
                />
              )}

              <span
                className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full text-[13px] tabular-nums md:self-start ${
                  isToday
                    ? "bg-cta px-1.5 font-semibold text-cta-fg md:-ml-1.5"
                    : `font-medium ${dayNumberColor}`
                }`}
              >
                {cell.day}
              </span>

              {totals && (
                <span className="flex max-w-full flex-col items-center text-[11px] leading-[14px] tracking-tight whitespace-nowrap tabular-nums md:items-end md:gap-0.5 md:text-[12px] md:leading-[18px] lg:text-[13px] lg:tracking-normal">
                  {totals.income > 0 && (
                    <span className="max-w-full truncate text-income">
                      +<Amount value={totals.income} />
                    </span>
                  )}
                  {totals.expense > 0 && (
                    <span
                      className={`max-w-full truncate ${
                        isLargeExpense(totals.expense)
                          ? "font-medium text-expense"
                          : "text-expense"
                      }`}
                    >
                      -<Amount value={totals.expense} />
                    </span>
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
