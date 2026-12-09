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
    <div className="flex flex-col gap-1">
      <dt className="text-[13px] text-fg-muted">{label}</dt>
      <dd
        className={`text-[22px] leading-7 font-semibold tracking-tight tabular-nums ${valueClassName}`}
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
    <dl className="flex shrink-0 items-end gap-12 border-b border-line px-6 py-4">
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
