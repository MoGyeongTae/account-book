"use client";

import {
  isExcludedByFilters,
  type RecurringFilters,
} from "../../_features/recurring/filters";
import {
  formatInstallmentRange,
  getInstallment,
  getOccurrence,
  type Transaction,
} from "../../_features/transactions/types";
import {
  categoryDotClassName,
  getCategoryColor,
} from "../../_constants/categoryColors";
import {
  isLargeExpense,
  selectDayTransactions,
  sumTotals,
} from "../../_features/transactions/selectors";
import { formatDayTitle } from "../../_lib/date";
import { formatWon } from "../../_lib/format";
import { useTransactionDrawer } from "../../_stores";
import { LoadingLabel, Skeleton } from "../ui/Skeleton";

/**
 * 정기·할부 내역이면 조용한 보조 라벨. 아직 오지 않은 예정 항목은 '예정'.
 * 할부는 '할부 2/6', 선결제는 '할부 1/3 · 선결제', 여러 회차를 합친 선결제는 '할부 1~2/3 · 선결제'.
 */
function recurringLabel(transaction: Transaction) {
  const installment = getInstallment(transaction);
  if (installment)
    return `할부 ${formatInstallmentRange(installment)}${installment.isPrepaid ? " · 선결제" : ""}`;
  if (transaction.isUpcoming) return "예정";
  if (getOccurrence(transaction)) return "정기";
  return null;
}

export default function DayInspector({
  date,
  transactions,
  filters,
}: {
  date: string;
  /** undefined면 불러오는 중 */
  transactions: Transaction[] | undefined;
  /** 끈 유형의 정기 항목은 흐리게 '합계 제외'로 보이고 그날 합계에서 빠진다. */
  filters: RecurringFilters;
}) {
  const isLoading = transactions === undefined;
  const dayTransactions = selectDayTransactions(transactions ?? [], date);
  const { income, expense } = sumTotals(
    dayTransactions.filter(
      (transaction) => !isExcludedByFilters(transaction, filters),
    ),
  );
  const openCreate = useTransactionDrawer((state) => state.openCreate);
  const openEdit = useTransactionDrawer((state) => state.openEdit);

  return (
    <section
      aria-labelledby="day-inspector-title"
      className="flex min-h-0 flex-col lg:flex-1"
    >
      <div className="shrink-0 px-4 pt-4 pb-3 md:px-5 md:pt-5">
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
            className="-mr-2 inline-flex h-10 items-center rounded-md px-2.5 text-[13px] lg:h-auto lg:px-2 lg:py-1 font-medium text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-fg"
          >
            + 추가
          </button>
        </div>
        <p className="mt-1 text-[13px] text-fg-secondary tabular-nums">
          지출 <span className="text-expense">{formatWon(expense)}</span>
          <span className="mx-1.5 text-fg-muted">·</span>
          수입 <span className="text-income">{formatWon(income)}</span>
        </p>
      </div>

      <div className="px-4 pb-2 md:px-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pb-0">
        {isLoading ? (
          <div>
            <ul className="border-t border-line-subtle">
              {[0, 1, 2].map((key) => (
                <li
                  key={key}
                  className="flex items-center justify-between gap-3 border-b border-line-subtle py-3"
                >
                  <span className="flex flex-col gap-1.5">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-16" />
                  </span>
                  <Skeleton className="h-4 w-20" />
                </li>
              ))}
            </ul>
            <LoadingLabel />
          </div>
        ) : dayTransactions.length === 0 ? (
          <p className="border-t border-line-subtle py-6 text-[13px] text-fg-muted">
            이 날의 내역이 없습니다.
          </p>
        ) : (
          <ul className="border-t border-line-subtle">
            {dayTransactions.map((transaction) => {
              const isIncome = transaction.type === "income";
              const label = recurringLabel(transaction);
              const isDimmed = isExcludedByFilters(transaction, filters);
              const amountClassName = isIncome
                ? "text-income"
                : isLargeExpense(transaction.amount)
                  ? "font-semibold text-expense"
                  : "text-expense";

              return (
                <li
                  key={transaction.id}
                  className="border-b border-line-subtle"
                >
                  <button
                    type="button"
                    onClick={() => openEdit(transaction)}
                    aria-label={`${transaction.memo || transaction.category.name} ${label ? `${label} ` : ""}${isIncome ? "수입" : "지출"} ${formatWon(transaction.amount)}${isDimmed ? ", 합계 제외" : ""} 수정`}
                    className="group -mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-md px-2 py-3 text-left transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg"
                  >
                    <div
                      className={`min-w-0 transition-opacity duration-[180ms] motion-reduce:transition-none ${isDimmed ? "opacity-55" : ""}`}
                    >
                      <p className="truncate text-sm text-fg">
                        {transaction.memo || transaction.category.name}
                      </p>
                      <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[12px] text-fg-muted tabular-nums">
                        <span
                          aria-hidden="true"
                          className={`${categoryDotClassName} size-2 ${getCategoryColor(transaction.category.color).bgClass}`}
                        />
                        <span className="truncate">
                          {transaction.category.name}
                          {label && <> · {label}</>}
                          {isDimmed && <> · 합계 제외</>}
                        </span>
                      </p>
                    </div>
                    <span
                      className={`flex shrink-0 items-center gap-1.5 transition-opacity duration-[180ms] motion-reduce:transition-none ${isDimmed ? "opacity-55" : ""}`}
                    >
                      <span
                        className={`text-sm font-medium tabular-nums ${amountClassName}`}
                      >
                        {isIncome ? "+" : "-"}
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
                        className="size-3.5 text-fg-muted transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100"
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
