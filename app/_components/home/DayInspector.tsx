"use client";

import type { Transaction } from "../../_features/transactions/types";
import {
  getCategoryLabel,
  isLargeExpense,
  selectDayTransactions,
  sumTotals,
} from "../../_features/transactions/selectors";
import { formatDayTitle } from "../../_lib/date";
import { formatWon } from "../../_lib/format";
import { useTransactionDrawer } from "../../_stores";

export default function DayInspector({
  date,
  transactions,
}: {
  date: string;
  transactions: Transaction[];
}) {
  const dayTransactions = selectDayTransactions(transactions, date);
  const { income, expense } = sumTotals(dayTransactions);
  const openCreate = useTransactionDrawer((state) => state.openCreate);
  const openEdit = useTransactionDrawer((state) => state.openEdit);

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
          <button
            type="button"
            onClick={() => openCreate(date)}
            className="-mr-2 rounded-md px-2 py-1 text-[13px] font-medium text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-fg"
          >
            + 추가
          </button>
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
                  className="border-b border-line-subtle"
                >
                  <button
                    type="button"
                    onClick={() => openEdit(transaction)}
                    aria-label={`${transaction.memo || getCategoryLabel(transaction)} ${isIncome ? "수입" : "지출"} ${formatWon(transaction.amount)} 수정`}
                    className="group -mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-md px-2 py-3 text-left transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm text-fg">
                        {transaction.memo || getCategoryLabel(transaction)}
                      </p>
                      <p className="mt-0.5 text-[12px] text-fg-muted">
                        {getCategoryLabel(transaction)}
                      </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`text-sm font-medium tabular-nums ${amountClassName}`}
                      >
                        {isIncome ? "+" : "−"}
                        {formatWon(transaction.amount)}
                      </span>
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className="size-3.5 text-fg-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                      >
                        <path d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5Z" />
                      </svg>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
