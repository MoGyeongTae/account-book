import type { MonthSummaryModel } from "../../_features/transactions/adapters";
import { formatSignedWon, formatWon } from "../../_lib/format";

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
  summary,
}: {
  summary: MonthSummaryModel | undefined;
}) {
  const balance = summary?.balance ?? 0;

  return (
    <dl className="grid shrink-0 grid-cols-3 gap-3 border-b border-line px-4 py-3 md:flex md:items-end md:gap-12 md:px-6 md:py-4">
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
  );
}
