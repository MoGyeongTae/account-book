import type { MonthSummaryModel } from "../../_features/transactions/adapters";
import {
  categoryDotClassName,
  getCategoryColor,
} from "../../_constants/categoryColors";
import { formatPercent, formatWon } from "../../_lib/format";
import EditCategoriesButton from "../categories/EditCategoriesButton";
import { LoadingLabel, Skeleton } from "../ui/Skeleton";

export default function CategoryBreakdown({
  month,
  summary,
}: {
  month: string;
  summary: MonthSummaryModel | undefined;
}) {
  const shares = summary?.expenseByCategory ?? [];

  return (
    <section
      aria-labelledby="category-breakdown-title"
      className="shrink-0 border-t border-line px-4 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:px-5 lg:pb-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <h2
            id="category-breakdown-title"
            className="text-[15px] font-semibold whitespace-nowrap"
          >
            카테고리별 지출
          </h2>
          <EditCategoriesButton />
        </div>
        {summary && (
          <span className="shrink-0 text-[13px] whitespace-nowrap text-fg-secondary tabular-nums">
            {formatWon(summary.expense)}
          </span>
        )}
      </div>

      {!summary ? (
        <div>
          <Skeleton className="mt-3 h-2 w-full rounded-sm" />
          <ul className="mt-3">
            {[0, 1, 2, 3].map((key) => (
              <li key={key} className="flex items-center gap-2.5 py-2">
                <Skeleton className="size-2.5 rounded-full" />
                <Skeleton className="h-3.5 w-12" />
                <Skeleton className="ml-auto h-3.5 w-20" />
                <Skeleton className="h-3.5 w-10" />
              </li>
            ))}
          </ul>
          <LoadingLabel />
        </div>
      ) : shares.length === 0 ? (
        <p className="mt-3 text-[13px] text-fg-muted">
          {Number(month.slice(5))}월 지출 내역이 없습니다.
        </p>
      ) : (
        <>
          <div
            className="mt-3 flex h-2 gap-px overflow-hidden rounded-sm"
            role="img"
            aria-label={shares
              .map((share) => `${share.label} ${formatPercent(share.ratio)}`)
              .join(", ")}
          >
            {shares.map((share) => (
              <span
                key={share.categoryId}
                className={getCategoryColor(share.color).bgClass}
                style={{ width: `${share.ratio * 100}%` }}
              />
            ))}
          </div>

          <ul className="mt-3">
            {shares.map((share) => (
              <li
                key={share.categoryId}
                className="flex items-center gap-2.5 py-1.5 text-[13px]"
              >
                <span
                  aria-hidden="true"
                  className={`${categoryDotClassName} ${getCategoryColor(share.color).bgClass}`}
                />
                <span className="min-w-0 flex-1 truncate text-fg">
                  {share.label}
                </span>
                <span className="text-fg tabular-nums">
                  {formatWon(share.amount)}
                </span>
                <span className="w-12 text-right text-fg-muted tabular-nums">
                  {formatPercent(share.ratio)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
