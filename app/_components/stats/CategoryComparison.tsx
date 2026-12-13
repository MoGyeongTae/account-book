import type { ExpenseCategory } from "../../_constants/categories";
import type { TrendMonth } from "../../_features/stats/types";
import { formatWon } from "../../_lib/format";
import { formatDeltaWon } from "./format";

type Row = {
  category: ExpenseCategory;
  label: string;
  current: number;
  previous: number;
};

/** 이번 달 금액 내림차순, 같으면 지난달 금액 내림차순 */
function buildRows(current: TrendMonth, previous: TrendMonth | undefined) {
  const rows = new Map<ExpenseCategory, Row>();
  for (const share of current.expenseByCategory) {
    rows.set(share.category, {
      category: share.category,
      label: share.label,
      current: share.amount,
      previous: 0,
    });
  }
  for (const share of previous?.expenseByCategory ?? []) {
    const row = rows.get(share.category);
    if (row) row.previous = share.amount;
    else
      rows.set(share.category, {
        category: share.category,
        label: share.label,
        current: 0,
        previous: share.amount,
      });
  }
  return [...rows.values()].sort(
    (a, b) => b.current - a.current || b.previous - a.previous,
  );
}

function MiniBar({
  value,
  max,
  className,
}: {
  value: number;
  max: number;
  className: string;
}) {
  const width = max > 0 ? (value / max) * 100 : 0;
  return (
    <span className="block h-1.5 w-full">
      <span
        className={`block h-full rounded-full ${className}`}
        // 0이 아니면 아주 작아도 보이게 최소 2px.
        style={{ width: value > 0 ? `max(2px, ${width}%)` : 0 }}
      />
    </span>
  );
}

/** 카테고리별 지출: 선택한 달 vs 지난달. 1px 구분선 안의 왼쪽 칸. */
export default function CategoryComparison({
  monthLabel,
  previousLabel,
  current,
  previous,
}: {
  monthLabel: string;
  previousLabel: string;
  current: TrendMonth | undefined;
  previous: TrendMonth | undefined;
}) {
  const rows = current ? buildRows(current, previous) : [];
  const max = rows.reduce(
    (value, row) => Math.max(value, row.current, row.previous),
    0,
  );

  return (
    <section
      aria-labelledby="category-comparison-title"
      className="min-w-0 px-4 py-4 md:px-6 md:py-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2
          id="category-comparison-title"
          className="text-[15px] font-semibold"
        >
          카테고리별 지출
        </h2>
        <div className="flex items-center gap-3 text-[12px] text-fg-muted">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-1.5 w-3 rounded-full bg-chart-expense"
            />
            {monthLabel}
          </span>
          {previous && (
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-1.5 w-3 rounded-full bg-chart-expense-muted"
              />
              {previousLabel}
            </span>
          )}
        </div>
      </div>

      {!current ? (
        <p className="mt-3 text-[13px] text-fg-muted">불러오는 중…</p>
      ) : rows.length === 0 ? (
        <p className="mt-3 text-[13px] text-fg-muted">
          {previous
            ? `${monthLabel}과 ${previousLabel} 모두 지출 내역이 없습니다.`
            : `${monthLabel} 지출 내역이 없습니다.`}
        </p>
      ) : (
        <>
          {!previous && (
            <p className="mt-2 text-[12px] text-fg-muted">
              이전 달이 이 기간 밖이라 {monthLabel}만 보여 줍니다.
            </p>
          )}
          <ul className="mt-3 flex flex-col gap-3">
            {rows.map((row) => {
              const delta = row.current - row.previous;
              return (
                <li
                  key={row.category}
                  className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto_4.75rem] items-center gap-x-3 text-[13px]"
                >
                  <span className="truncate text-fg">{row.label}</span>
                  <span className="flex flex-col gap-1" aria-hidden="true">
                    <MiniBar
                      value={row.current}
                      max={max}
                      className="bg-chart-expense"
                    />
                    {previous && (
                      <MiniBar
                        value={row.previous}
                        max={max}
                        className="bg-chart-expense-muted"
                      />
                    )}
                  </span>
                  <span className="flex flex-col items-end leading-4 tabular-nums">
                    <span className="text-fg">
                      <span className="sr-only">{monthLabel} </span>
                      {formatWon(row.current)}
                    </span>
                    {previous && (
                      <span className="mt-0.5 text-[12px] text-fg-muted">
                        <span className="sr-only">{previousLabel} </span>
                        {formatWon(row.previous)}
                      </span>
                    )}
                  </span>
                  <span className="text-right text-[12px] whitespace-nowrap text-fg-secondary tabular-nums">
                    {previous ? (
                      <>
                        <span className="sr-only">증감 </span>
                        {formatDeltaWon(delta)}
                      </>
                    ) : (
                      <span className="text-fg-muted">—</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
