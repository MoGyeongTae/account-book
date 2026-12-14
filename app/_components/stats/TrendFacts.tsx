import {
  type SummaryTrend,
  TREND_MONTHS,
  type TrendMonth,
} from "../../_features/stats/types";
import { formatMonthShort } from "../../_lib/date";
import { formatWon } from "../../_lib/format";
import { LoadingLabel, Skeleton } from "../ui/Skeleton";
import { formatMonthRange, panelClassName } from "./format";

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-4 py-2.5 text-[13px] lg:flex-col lg:justify-center lg:gap-1 lg:px-5 lg:py-1 lg:first:pl-0">
      <dt className="shrink-0 text-fg-secondary">{label}</dt>
      <dd className="max-w-full min-w-0 truncate text-right font-medium text-fg tabular-nums lg:text-left lg:text-[15px] lg:font-semibold">
        {value}
      </dd>
    </div>
  );
}

/** 선택한 달 예산 사용률 미니 막대 */
function BudgetUsage({
  monthLabel,
  current,
}: {
  monthLabel: string;
  current: TrendMonth;
}) {
  const budget = current.budgetAmount;
  if (budget === null || budget <= 0) {
    return (
      <p className="text-[12.5px] text-fg-muted">
        {monthLabel} 예산이 설정되지 않았어요.
      </p>
    );
  }
  const usage = current.expense / budget;
  const isOver = current.expense > budget;
  const percent = Math.round(usage * 100);
  return (
    <>
      <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
        <span className="text-fg-secondary">{monthLabel} 예산 사용</span>
        <span
          className={`font-semibold tabular-nums ${isOver ? "text-danger" : "text-fg"}`}
        >
          {percent}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${monthLabel} 예산 사용률`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(percent, 100)}
        aria-valuetext={`${percent}%`}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-hover"
      >
        <span
          className={`block h-full rounded-full ${isOver ? "bg-danger" : "bg-chart-budget"}`}
          style={{ width: `${Math.min(usage, 1) * 100}%` }}
        />
      </div>
      <p className="mt-2 flex justify-between gap-3 text-[12px] text-fg-muted tabular-nums">
        <span>예산 {formatWon(budget)}</span>
        <span className={isOver ? "font-medium text-danger" : undefined}>
          {isOver
            ? `${formatWon(current.expense - budget)} 초과`
            : `${formatWon(budget - current.expense)} 남음`}
        </span>
      </p>
    </>
  );
}

/** 최근 6개월 하이라이트 3개 + 선택한 달 예산 사용률(lg+는 한 줄 4칸). 해석이나 조언 문구는 넣지 않는다. */
export default function TrendFacts({
  trend,
  monthLabel,
  current,
}: {
  trend: SummaryTrend | undefined;
  monthLabel: string;
  current: TrendMonth | undefined;
}) {
  const items = trend?.items ?? [];
  const first = items[0]?.month;
  const last = items[items.length - 1]?.month;
  const stats = trend?.stats;
  const monthOf = (month: string) => formatMonthShort(month, last);

  return (
    <section
      aria-labelledby="trend-facts-title"
      className={`${panelClassName} flex min-w-0 flex-col p-4 md:p-5`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="trend-facts-title" className="text-[15px] font-semibold">
          {trend?.months ?? TREND_MONTHS}개월 하이라이트
        </h2>
        {first && last && (
          <span className="text-[12px] text-fg-muted tabular-nums">
            {formatMonthRange(first, last)}
          </span>
        )}
      </div>
      {!stats || !current ? (
        <div className="mt-2 flex flex-1 flex-col lg:mt-3 lg:grid lg:grid-cols-4 lg:items-center lg:gap-4">
          {[0, 1, 2].map((key) => (
            <div
              key={key}
              className="flex items-center justify-between gap-4 py-3 lg:flex-col lg:items-start lg:gap-2 lg:py-1"
            >
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
          <div className="mt-auto rounded-lg bg-surface p-3.5 pt-3 lg:mt-0">
            <div className="flex justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-10" />
            </div>
            <Skeleton className="mt-2.5 h-1.5 w-full rounded-full" />
            <Skeleton className="mt-2.5 h-3.5 w-36" />
          </div>
          <LoadingLabel />
        </div>
      ) : (
        <div className="flex flex-1 flex-col lg:mt-3 lg:grid lg:grid-cols-4 lg:items-center lg:gap-4">
          <dl className="mt-1.5 mb-3 divide-y divide-line-subtle lg:col-span-3 lg:m-0 lg:grid lg:grid-cols-3 lg:divide-x lg:divide-y-0">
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
          <div className="mt-auto rounded-lg bg-surface p-3.5 pt-3 lg:mt-0">
            <BudgetUsage monthLabel={monthLabel} current={current} />
          </div>
        </div>
      )}
    </section>
  );
}
