import type { SummaryTrend } from "../../_features/stats/types";
import { formatMonthShort } from "../../_lib/date";
import { formatWon } from "../../_lib/format";
import { formatMonthRange } from "./format";

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5 text-[13px]">
      <dt className="shrink-0 text-fg-secondary">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium text-fg tabular-nums">
        {value}
      </dd>
    </div>
  );
}

/** 최근 6개월 지출 사실 4줄. 해석이나 조언 문구는 넣지 않는다. */
export default function TrendFacts({
  trend,
}: {
  trend: SummaryTrend | undefined;
}) {
  const items = trend?.items ?? [];
  const first = items[0]?.month;
  const last = items[items.length - 1]?.month;
  const stats = trend?.stats;
  const monthOf = (month: string) => formatMonthShort(month, last);

  return (
    <section
      aria-labelledby="trend-facts-title"
      className="min-w-0 px-4 py-4 md:px-6 md:py-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="trend-facts-title" className="text-[15px] font-semibold">
          최근 {trend?.months ?? 6}개월 지출
        </h2>
        {first && last && (
          <span className="text-[12px] text-fg-muted tabular-nums">
            {formatMonthRange(first, last)}
          </span>
        )}
      </div>
      {!stats ? (
        <p className="mt-3 text-[13px] text-fg-muted">불러오는 중…</p>
      ) : (
        <dl className="mt-1.5 divide-y divide-line-subtle">
          <Fact label="월평균 지출" value={formatWon(stats.averageExpense)} />
          <Fact
            label="가장 많이 쓴 달"
            value={
              stats.maxExpenseMonth
                ? `${monthOf(stats.maxExpenseMonth.month)} · ${formatWon(stats.maxExpenseMonth.expense)}`
                : "지출 없음"
            }
          />
          <Fact
            label="가장 적게 쓴 달"
            value={
              stats.minExpenseMonth
                ? `${monthOf(stats.minExpenseMonth.month)} · ${formatWon(stats.minExpenseMonth.expense)}`
                : "지출 없음"
            }
          />
          <Fact
            label="예산 달성"
            value={
              stats.budgetTrackedMonths === 0
                ? "예산 미설정"
                : `${stats.budgetAchievedMonths} / ${stats.budgetTrackedMonths}개월`
            }
          />
        </dl>
      )}
    </section>
  );
}
