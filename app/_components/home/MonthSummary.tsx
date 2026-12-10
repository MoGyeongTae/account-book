import type { Transaction } from "../../_features/transactions/types";
import { selectMonthSummary } from "../../_features/transactions/selectors";
import { formatSignedWon, formatWon } from "../../_lib/format";

function Stat({
  label,
  value,
  valueClassName = "text-fg",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 md:gap-1">
      <dt className="text-[12px] text-fg-muted md:text-[13px]">{label}</dt>
      <dd
        title={value}
        className={`truncate text-[15px] leading-5 font-semibold tracking-tight whitespace-nowrap tabular-nums md:overflow-visible md:text-[22px] md:leading-7 ${valueClassName}`}
      >
        {value}
      </dd>
    </div>
  );
}

export default function MonthSummary({
  transactions,
}: {
  transactions: Transaction[];
}) {
  const { expense, income, balance } = selectMonthSummary(transactions);

  return (
    <dl className="grid shrink-0 grid-cols-3 gap-3 border-b border-line px-4 py-3 md:flex md:items-end md:gap-12 md:px-6 md:py-4">
      <Stat label="지출" value={formatWon(expense)} />
      <Stat
        label="수입"
        value={formatSignedWon(income)}
        valueClassName="text-income"
      />
      <Stat
        label="잔액"
        value={formatSignedWon(balance)}
        valueClassName={balance < 0 ? "text-danger" : "text-fg"}
      />
    </dl>
  );
}
