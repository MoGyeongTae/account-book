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
import { formatNumber, formatWon } from "../../_lib/format";
import { useAppStore } from "../../_stores";

type MonthCalendarProps = {
  month: string;
  today: string;
  selectedDate: string;
  dailyTotals: Map<string, Totals>;
};

function describeDay(date: string, totals: Totals | undefined) {
  const parts = [formatDayLong(date)];
  if (totals?.income) parts.push(`수입 ${formatWon(totals.income)}`);
  if (totals?.expense) parts.push(`지출 ${formatWon(totals.expense)}`);
  return parts.join(", ");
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
            className={`px-3 py-2 text-[12px] font-medium ${
              index === 0 ? "text-danger" : "text-fg-muted"
            }`}
          >
            {label}
          </div>
        ))}
      </div>

      <div
        className="grid min-h-0 flex-1 grid-cols-7"
        style={{
          gridTemplateRows: `repeat(${weeks.length}, minmax(5.5rem, 1fr))`,
        }}
      >
        {weeks.flat().map((cell) => {
          const totals = cell.inMonth ? dailyTotals.get(cell.date) : undefined;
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
              className={`relative flex min-w-0 flex-col justify-between border-b border-line-subtle px-3 pt-2.5 pb-2 text-left transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg ${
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
                className={`inline-flex h-6 min-w-6 items-center justify-center self-start rounded-full text-[13px] tabular-nums ${
                  isToday
                    ? "-ml-1.5 bg-cta px-1.5 font-semibold text-cta-fg"
                    : `font-medium ${dayNumberColor}`
                }`}
              >
                {cell.day}
              </span>

              {totals && (
                <span className="flex flex-col items-end gap-0.5 text-[13px] leading-[18px] tabular-nums">
                  {totals.income > 0 && (
                    <span className="truncate text-income">
                      +{formatNumber(totals.income)}
                    </span>
                  )}
                  {totals.expense > 0 && (
                    <span
                      className={`truncate ${
                        isLargeExpense(totals.expense)
                          ? "font-medium text-danger"
                          : "text-fg"
                      }`}
                    >
                      −{formatNumber(totals.expense)}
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
