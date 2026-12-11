"use client";

import type { Totals } from "../../_features/transactions/selectors";
import { isLargeExpense } from "../../_features/transactions/selectors";
import {
  type CalendarGrid,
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
  /** 예산 월 (YYYY-MM) */
  month: string;
  /** 예산 월 기간을 덮는 주 그리드 */
  grid: CalendarGrid;
  today: string;
  selectedDate: string;
  /** 그리드 전체의 날짜별 합계. undefined면 아직 불러오는 중 */
  dailyTotals: Record<string, Totals> | undefined;
  /** 시작일이 1이 아니면 그리드가 두 달에 걸치므로 매달 1일에 달을 붙인다. */
  showMonthStart: boolean;
};

function describeDay(
  date: string,
  inPeriod: boolean,
  totals: Totals | undefined,
) {
  const parts = [formatDayLong(date)];
  if (!inPeriod) parts.push("이번 예산 기간 밖");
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
  grid,
  today,
  selectedDate,
  dailyTotals,
  showMonthStart,
}: MonthCalendarProps) {
  const setSelectedDate = useAppStore((state) => state.setSelectedDate);
  const { weeks } = grid;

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
          const totals = dailyTotals?.[cell.date];
          const isToday = cell.date === today;
          const isSelected = cell.date === selectedDate;
          const isSunday = cell.weekday === 0;
          const isLastColumn = cell.weekday === 6;

          const dayNumberColor = !cell.inPeriod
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
              aria-label={describeDay(cell.date, cell.inPeriod, totals)}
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
                {showMonthStart && cell.day === 1
                  ? `${Number(cell.date.slice(5, 7))}.1`
                  : cell.day}
              </span>

              {totals && (
                // 기간 밖 날의 금액은 흐리게 보여, 이번 예산 월 합계에 들지 않음을 드러낸다.
                <span
                  className={`flex max-w-full flex-col items-center text-[11px] leading-[14px] tracking-tight whitespace-nowrap tabular-nums md:items-end md:gap-0.5 md:text-[12px] md:leading-[18px] lg:text-[13px] lg:tracking-normal ${
                    cell.inPeriod ? "" : "opacity-50"
                  }`}
                >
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
