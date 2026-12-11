import type { BudgetPeriod } from "../../_features/budgets/period";
import type { MonthSummaryModel } from "../../_features/transactions/adapters";
import { formatSignedWon, formatWon } from "../../_lib/format";
import MonthBudget from "../budget/MonthBudget";
import IncludeUpcomingToggle from "./IncludeUpcomingToggle";

function Stat({
  label,
  value,
  valueClassName = "text-fg",
}: {
  label: string;
  /** undefined면 불러오는 중 */
  value: string | undefined;
  valueClassName?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 md:gap-1">
      <dt className="text-[12px] text-fg-muted md:text-[13px]">{label}</dt>
      {value === undefined ? (
        <dd className="flex h-5 items-center md:h-7">
          <span className="h-3.5 w-16 animate-pulse rounded bg-surface-hover motion-reduce:animate-none md:h-5 md:w-28" />
          <span className="sr-only">불러오는 중</span>
        </dd>
      ) : (
        <dd
          title={value}
          className={`truncate text-[15px] leading-5 font-semibold tracking-tight whitespace-nowrap tabular-nums md:overflow-visible md:text-[22px] md:leading-7 ${valueClassName}`}
        >
          {value}
        </dd>
      )}
    </div>
  );
}

export default function MonthSummary({
  month,
  today,
  period,
  summary,
}: {
  month: string;
  today: string;
  /** 예산 월 기간. 요약 합계도 같은 기간으로 집계돼 온다. */
  period: BudgetPeriod;
  summary: MonthSummaryModel | undefined;
}) {
  const balance = summary?.balance ?? 0;

  return (
    // lg 이상: 지출·수입·잔액 오른쪽에 예산을 같은 줄로, '예정 포함'은 예산 위 오른쪽.
    // 그 아래: '예정 포함'은 요약 오른쪽(md)·밑(모바일), 예산은 1px 구분선 아래 한 줄.
    <div className="shrink-0 border-b border-line lg:flex lg:items-end lg:justify-between lg:gap-6 lg:px-6 xl:gap-8 lg:py-4">
      <div className="md:flex md:items-end md:justify-between lg:block lg:shrink-0">
        <dl className="grid grid-cols-3 gap-3 px-4 py-3 md:flex md:items-end md:gap-12 md:px-6 md:py-4 lg:shrink-0 lg:gap-6 lg:p-0 xl:gap-12">
          <Stat
            label="지출"
            value={summary && formatWon(summary.expense)}
            valueClassName="text-expense"
          />
          <Stat
            label="수입"
            value={summary && formatSignedWon(summary.income)}
            valueClassName="text-income"
          />
          <Stat
            label="잔액"
            value={summary && formatSignedWon(balance)}
            valueClassName={balance < 0 ? "text-danger" : "text-fg"}
          />
        </dl>
        <div className="-mt-1.5 flex justify-end px-4 pb-1 md:mt-0 md:px-6 md:pb-3 lg:hidden">
          <IncludeUpcomingToggle className="h-10" />
        </div>
      </div>
      <div className="lg:flex lg:max-w-[380px] lg:min-w-0 lg:flex-1 lg:flex-col lg:items-end lg:gap-0.5">
        <div className="hidden lg:flex">
          <IncludeUpcomingToggle className="h-7" />
        </div>
        <MonthBudget
          month={month}
          today={today}
          period={summary?.period ?? period}
          spent={summary?.expense}
        />
      </div>
    </div>
  );
}
