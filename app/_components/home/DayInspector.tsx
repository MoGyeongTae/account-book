import Link from "next/link";
import type { Transaction } from "../../_features/transactions/types";
import {
  getCategoryLabel,
  isLargeExpense,
  selectDayTransactions,
  sumTotals,
} from "../../_features/transactions/selectors";
import { formatDayTitle } from "../../_lib/date";
import { formatWon } from "../../_lib/format";

export default function DayInspector({
  date,
  transactions,
}: {
  date: string;
  transactions: Transaction[];
}) {
  const dayTransactions = selectDayTransactions(transactions, date);
  const { income, expense } = sumTotals(dayTransactions);

  return (
    <section
      aria-labelledby="day-inspector-title"
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="shrink-0 px-5 pt-5 pb-3">
        <div className="flex items-center justify-between">
          <h2
            id="day-inspector-title"
            className="text-[15px] font-semibold tabular-nums"
          >
            {formatDayTitle(date)}
          </h2>
          <Link
            href={`/${date}/add`}
            className="-mr-2 rounded-md px-2 py-1 text-[13px] font-medium text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-fg"
          >
            + 추가
          </Link>
        </div>
        <p className="mt-1 text-[13px] text-fg-secondary tabular-nums">
          지출 {formatWon(expense)}
          <span className="mx-1.5 text-fg-muted">·</span>
          수입 <span className="text-income">{formatWon(income)}</span>
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5">
        {dayTransactions.length === 0 ? (
          <p className="border-t border-line-subtle py-6 text-[13px] text-fg-muted">
            이 날의 내역이 없습니다.
          </p>
        ) : (
          <ul className="border-t border-line-subtle">
            {dayTransactions.map((transaction) => {
              const isIncome = transaction.type === "income";
              const amountClassName = isIncome
                ? "text-income"
                : isLargeExpense(transaction.amount)
                  ? "text-danger"
                  : "text-fg";

              return (
                <li
                  key={transaction.id}
                  className="flex items-center justify-between gap-3 border-b border-line-subtle py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-fg">
                      {transaction.memo || getCategoryLabel(transaction)}
                    </p>
                    <p className="mt-0.5 text-[12px] text-fg-muted">
                      {getCategoryLabel(transaction)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-medium tabular-nums ${amountClassName}`}
                  >
                    {isIncome ? "+" : "−"}
                    {formatWon(transaction.amount)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
