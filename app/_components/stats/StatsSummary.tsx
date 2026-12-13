import type { TrendMonth } from "../../_features/stats/types";
import { formatSignedWon, formatWon } from "../../_lib/format";
import { describeChange, formatRate } from "./format";

function Cell({
  label,
  value,
  valueClassName = "text-fg",
  detail,
}: {
  label: string;
  /** undefined면 불러오는 중 */
  value: string | undefined;
  valueClassName?: string;
  detail: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-4 py-3 md:px-6 md:py-4">
      <dt className="text-[12px] text-fg-muted md:text-[13px]">{label}</dt>
      {value === undefined ? (
        <dd className="flex flex-col gap-1.5 py-1">
          <span className="h-5 w-28 animate-pulse rounded bg-surface-hover motion-reduce:animate-none md:h-6" />
          <span className="h-3.5 w-40 animate-pulse rounded bg-surface-hover motion-reduce:animate-none" />
          <span className="sr-only">불러오는 중</span>
        </dd>
      ) : (
        <>
          <dd
            className={`truncate text-[20px] leading-7 font-semibold tracking-tight whitespace-nowrap tabular-nums md:text-[22px] ${valueClassName}`}
          >
            {value}
          </dd>
          <dd className="truncate text-[12px] leading-4 text-fg-secondary tabular-nums md:text-[13px] md:leading-5">
            {detail}
          </dd>
        </>
      )}
    </div>
  );
}

/** 선택한 달의 지출·수입·순저축. 3열(데스크톱·태블릿), 1열(모바일), 1px 구분선. */
export default function StatsSummary({
  monthLabel,
  current,
  previous,
}: {
  monthLabel: string;
  current: TrendMonth | undefined;
  /** 창 안의 이전 달. 창의 첫 달이면 undefined */
  previous: TrendMonth | undefined;
}) {
  const balance = current?.balance ?? 0;
  const income = current?.income ?? 0;
  const budget = current?.budgetAmount ?? null;

  const savings =
    income > 0 ? `저축률 ${formatRate(balance / income)}` : "수입 없음";
  const usage =
    budget === null
      ? "예산 미설정"
      : `예산 ${Math.round(((current?.expense ?? 0) / budget) * 100)}% 사용`;
  const isOverBudget = budget !== null && (current?.expense ?? 0) > budget;

  return (
    <dl className="grid shrink-0 grid-cols-1 divide-y divide-line border-b border-line md:grid-cols-3 md:divide-x md:divide-y-0">
      <Cell
        label={`${monthLabel} 지출`}
        value={current && formatWon(current.expense)}
        valueClassName="text-expense"
        detail={current && describeChange(current.expense, previous?.expense)}
      />
      <Cell
        label={`${monthLabel} 수입`}
        value={current && formatSignedWon(current.income)}
        valueClassName="text-income"
        detail={current && describeChange(current.income, previous?.income)}
      />
      <Cell
        label={`${monthLabel} 순저축`}
        value={current && formatSignedWon(balance)}
        valueClassName={balance < 0 ? "text-danger" : "text-fg"}
        detail={
          <>
            {savings}
            <span aria-hidden="true" className="px-1.5 text-fg-muted">
              ·
            </span>
            <span className={isOverBudget ? "text-danger" : undefined}>
              {usage}
            </span>
          </>
        }
      />
    </dl>
  );
}
