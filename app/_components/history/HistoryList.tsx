import {
  categoryDotClassName,
  getCategoryColor,
} from "../../_constants/categoryColors";
import { sumTotals } from "../../_features/transactions/selectors";
import {
  getTransactionLabel,
  type Transaction,
} from "../../_features/transactions/types";
import { formatDayTitle } from "../../_lib/date";
import { formatWon } from "../../_lib/format";
import { useTransactionDrawer } from "../../_stores";
import { LoadingLabel, Skeleton } from "../ui/Skeleton";

/** 올해가 아니면 연도를 붙인다(2년까지 조회할 수 있어 같은 월일이 겹칠 수 있다). */
function dayTitle(date: string, today: string) {
  const year = date.slice(0, 4);
  const title = formatDayTitle(date);
  return year === today.slice(0, 4) ? title : `${year}년 ${title}`;
}

function shortDate(date: string, today: string) {
  const isThisYear = date.slice(0, 4) === today.slice(0, 4);
  return date.slice(isThisYear ? 5 : 0).replaceAll("-", ".");
}

function Row({
  transaction,
  date,
}: {
  transaction: Transaction;
  /** 금액순에서만 보이는 날짜 */
  date?: string;
}) {
  const openEdit = useTransactionDrawer((state) => state.openEdit);
  const isIncome = transaction.type === "income";
  const label = getTransactionLabel(transaction);
  const description = [
    date,
    transaction.category.name,
    transaction.memo,
    label,
    isIncome ? "수입" : "지출",
    formatWon(transaction.amount),
    "수정",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <li className="border-b border-line-subtle last:border-b-0">
      <button
        type="button"
        onClick={() => openEdit(transaction)}
        aria-label={description}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg md:px-5"
      >
        {/* md 이상은 한 줄(날짜 · 카테고리 · 메모 · 금액), 그보다 좁으면 메모 아래에 날짜·카테고리 */}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 md:flex-row md:items-center md:gap-4">
          <span className="order-2 flex min-w-0 items-center gap-2 text-[12px] text-fg-muted md:order-1 md:shrink-0 md:text-[13px] md:text-fg-secondary">
            {date && (
              <span className="shrink-0 tabular-nums md:w-[4.75rem]">
                {date}
              </span>
            )}
            <span className="flex min-w-0 items-center gap-1.5 md:w-36">
              <span
                aria-hidden="true"
                className={`${categoryDotClassName} size-2 ${getCategoryColor(transaction.category.color).bgClass}`}
              />
              <span className="truncate">{transaction.category.name}</span>
            </span>
          </span>
          <span className="order-1 flex min-w-0 items-center gap-2 md:order-2">
            <span
              className={`truncate text-sm ${transaction.memo ? "text-fg" : "text-fg-muted"}`}
            >
              {transaction.memo || "메모 없음"}
            </span>
            {label && (
              <span className="inline-flex h-5 shrink-0 items-center rounded-md border border-line px-1.5 text-[11.5px] font-medium whitespace-nowrap text-fg-secondary tabular-nums">
                {label}
              </span>
            )}
          </span>
        </span>
        <span
          className={`shrink-0 text-sm font-medium tabular-nums ${isIncome ? "text-income" : "text-expense"}`}
        >
          {isIncome ? "+" : "-"}
          {formatWon(transaction.amount)}
        </span>
      </button>
    </li>
  );
}

/** 이미 날짜순인 항목을 날짜별로 묶는다(순서 유지). */
function groupByDate(items: readonly Transaction[]) {
  const groups = new Map<string, Transaction[]>();
  for (const item of items) {
    const group = groups.get(item.date);
    if (group) group.push(item);
    else groups.set(item.date, [item]);
  }
  return [...groups];
}

function DayGroup({
  date,
  items,
  today,
}: {
  date: string;
  items: Transaction[];
  today: string;
}) {
  const { income, expense } = sumTotals(items);
  return (
    <section className="border-b border-line last:border-b-0">
      <div className="flex items-center justify-between gap-3 border-b border-line-subtle bg-surface px-4 py-2 md:px-5">
        <h2 className="text-[13px] font-semibold whitespace-nowrap tabular-nums">
          {dayTitle(date, today)}
        </h2>
        {/* 화면에 보이는 항목만의 소계 */}
        <p className="flex min-w-0 flex-wrap justify-end gap-x-2.5 text-[12px] font-medium tabular-nums">
          {income > 0 && (
            <span className="whitespace-nowrap text-income">
              <span className="sr-only">수입 </span>+{formatWon(income)}
            </span>
          )}
          {expense > 0 && (
            <span className="whitespace-nowrap text-expense">
              <span className="sr-only">지출 </span>-{formatWon(expense)}
            </span>
          )}
        </p>
      </div>
      <ul>
        {items.map((item) => (
          <Row key={item.id} transaction={item} />
        ))}
      </ul>
    </section>
  );
}

/** 날짜순이면 날짜별 그룹, 금액순이면 날짜가 붙은 단일 리스트 */
export default function HistoryList({
  items,
  grouped,
  today,
}: {
  items: readonly Transaction[];
  grouped: boolean;
  today: string;
}) {
  if (grouped)
    return groupByDate(items).map(([date, group]) => (
      <DayGroup key={date} date={date} items={group} today={today} />
    ));
  return (
    <ul>
      {items.map((item) => (
        <Row
          key={item.id}
          transaction={item}
          date={shortDate(item.date, today)}
        />
      ))}
    </ul>
  );
}

export function HistoryListSkeleton() {
  return (
    <div>
      <div className="border-b border-line-subtle bg-surface px-4 py-2.5 md:px-5">
        <Skeleton className="h-4 w-24" />
      </div>
      <ul>
        {[0, 1, 2, 3, 4, 5].map((key) => (
          <li
            key={key}
            className="flex items-center justify-between gap-3 border-b border-line-subtle px-4 py-3.5 last:border-b-0 md:px-5"
          >
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-20" />
          </li>
        ))}
      </ul>
      <LoadingLabel />
    </div>
  );
}
