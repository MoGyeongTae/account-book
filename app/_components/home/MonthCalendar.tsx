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
  /** 달력의 달 (YYYY-MM) */
  month: string;
  /** 그 달의 주 그리드 */
  grid: CalendarGrid;
  today: string;
  selectedDate: string;
  /** 그리드 전체의 날짜별 합계. undefined면 아직 불러오는 중 */
  dailyTotals: Record<string, Totals> | undefined;
  /** '고정 지출/수입 포함'을 꺼서 합계에서 뺀 정기 항목의 날짜별 합계. 흐린 줄로 따로 보여 준다. */
  excludedTotals?: Record<string, Totals>;
};

function describeDay(
  date: string,
  totals: Totals | undefined,
  excluded: Totals | undefined,
) {
  const parts = [formatDayLong(date)];
  if (totals?.income) parts.push(`수입 ${formatWon(totals.income)}`);
  if (totals?.expense) parts.push(`지출 ${formatWon(totals.expense)}`);
  if (excluded?.income)
    parts.push(`합계 제외 고정 수입 ${formatWon(excluded.income)}`);
  if (excluded?.expense)
    parts.push(`합계 제외 고정 지출 ${formatWon(excluded.expense)}`);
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

/** 합계에서 뺀 흐린 고정 금액 앞 '제외'. 좁은 셀(md 미만)에서는 축약 금액만. */
function ExcludedMark() {
  return <span className="hidden md:inline">제외 </span>;
}

export default function MonthCalendar({
  month,
  grid,
  today,
  selectedDate,
  dailyTotals,
  excludedTotals,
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
          const excluded = excludedTotals?.[cell.date];
          // 합계에 넣는 금액 먼저, 그 아래에 합계에서 뺀 고정 금액을 흐리게.
          const lines = [
            { kind: "income", value: totals?.income ?? 0, excluded: false },
            { kind: "expense", value: totals?.expense ?? 0, excluded: false },
            { kind: "income", value: excluded?.income ?? 0, excluded: true },
            { kind: "expense", value: excluded?.expense ?? 0, excluded: true },
          ].filter((line) => line.value > 0);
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
              aria-label={describeDay(cell.date, totals, excluded)}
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

              {lines.length > 0 && (
                // 앞뒤 달 칸의 금액은 흐리게 보인다. 예산 시작일과 무관하게 같은 모양이다.
                // '고정 지출/수입 포함'을 끄면 그 정기 금액은 합계 줄 아래에 흐리게 따로 보인다.
                <span
                  className={`flex max-w-full flex-col items-center text-[11px] leading-[14px] tracking-tight whitespace-nowrap tabular-nums md:items-end md:gap-0.5 md:text-[12px] md:leading-[18px] lg:text-[13px] lg:tracking-normal ${
                    cell.inMonth ? "" : "opacity-50"
                  }`}
                >
                  {lines.map((line) => (
                    <span
                      key={`${line.kind}-${line.excluded}`}
                      className={`max-w-full truncate ${
                        line.kind === "income" ? "text-income" : "text-expense"
                      } ${
                        line.excluded
                          ? "opacity-45"
                          : line.kind === "expense" &&
                              isLargeExpense(line.value)
                            ? "font-medium"
                            : ""
                      }`}
                    >
                      {line.excluded && <ExcludedMark />}
                      {line.kind === "income" ? "+" : "-"}
                      <Amount value={line.value} />
                    </span>
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
