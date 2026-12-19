"use client";

import { useMemo } from "react";
import { useCategories } from "../../_features/categories/queries";
import { useSearchTransactions } from "../../_features/transactions/queries";
import {
  type SearchParams,
  resolvePresetRange,
  validateSearchRange,
} from "../../_features/transactions/search";
import { formatNumber, formatSignedWon, formatWon } from "../../_lib/format";
import { useDebouncedValue } from "../../_lib/useDebouncedValue";
import { useToday } from "../../_lib/useToday";
import { DEFAULT_HISTORY_FILTERS, useHistoryFilters } from "../../_stores";
import CategoryManagerDrawer from "../categories/CategoryManagerDrawer";
import RecurringDrawer from "../recurring/RecurringDrawer";
import { panelClassName } from "../stats/format";
import { Kpi } from "../stats/StatsSummary";
import TransactionDrawer from "../transactions/TransactionDrawer";
import LoadError from "../ui/LoadError";
import { secondaryButtonClassName } from "../ui/styles";
import HistoryFilters from "./HistoryFilters";
import HistoryList, { HistoryListSkeleton } from "./HistoryList";

const SEARCH_DEBOUNCE_MS = 250;

/** "12.01 – 12.31". 올해가 아닌 날이 있으면 "25.11.01 – 26.01.31"처럼 연도를 붙인다. */
function formatRange(from: string, to: string, today: string) {
  const year = today.slice(0, 4);
  const isThisYear = from.slice(0, 4) === year && to.slice(0, 4) === year;
  const format = (date: string) =>
    date.slice(isThisYear ? 5 : 2).replaceAll("-", ".");
  return `${format(from)} – ${format(to)}`;
}

export default function HistoryWorkspace() {
  const today = useToday();
  const filters = useHistoryFilters();
  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data;

  const q = useDebouncedValue(filters.q, SEARCH_DEBOUNCE_MS).trim();
  const { preset, customFrom, customTo, type, kind, sort } = filters;
  const range =
    preset === "custom"
      ? { from: customFrom, to: customTo }
      : resolvePresetRange(preset, today);
  const rangeError = validateSearchRange(range);

  // 관리에서 지운 카테고리가 보이지 않는 조건으로 남지 않게, 지금 있는 것만 쓴다.
  const categoryIds = useMemo(() => {
    if (!categories) return filters.categoryIds;
    const known = new Set(
      [...categories.expense, ...categories.income].map((item) => item.id),
    );
    return filters.categoryIds.filter((id) => known.has(id));
  }, [categories, filters.categoryIds]);

  const params: SearchParams = {
    ...range,
    q,
    type: type === "all" ? null : type,
    kind: kind === "all" ? null : kind,
    // 고른 순서와 상관없이 같은 조건은 같은 캐시를 쓴다.
    categoryIds: [...categoryIds].sort(),
    sort,
  };
  const query = useSearchTransactions(params, rangeError === undefined);

  // 기간이 잘못되면 요청을 보내지 않고, 이전 결과도 새 조건의 결과처럼 보이지 않게 숨긴다.
  const pages = rangeError ? undefined : query.data?.pages;
  const latest = pages?.[pages.length - 1];
  // 페이지를 받는 사이 내역이 늘면 경계 항목이 두 번 올 수 있어 id로 한 번만 남긴다.
  const items = useMemo(() => {
    const byId = new Map(
      (pages ?? []).flatMap((page) =>
        page.items.map((item) => [item.id, item] as const),
      ),
    );
    return [...byId.values()];
  }, [pages]);
  const remaining = latest ? latest.totalCount - items.length : 0;

  const isDefault =
    filters.q === "" &&
    preset === DEFAULT_HISTORY_FILTERS.preset &&
    sort === DEFAULT_HISTORY_FILTERS.sort &&
    type === DEFAULT_HISTORY_FILTERS.type &&
    kind === DEFAULT_HISTORY_FILTERS.kind &&
    categoryIds.length === 0;

  // 기간 오류·조회 실패면 스켈레톤 대신 "–"
  const hasNoResult = rangeError !== undefined || (query.isError && !latest);
  const summary = latest?.summary;
  const kpiValue = (value: string | undefined) => (hasNoResult ? "–" : value);
  const kpiDetail = (text: string | undefined) => {
    if (rangeError) return { text: "기간 확인 필요" };
    if (hasNoResult) return { text: "불러오지 못함" };
    return text === undefined ? undefined : { text };
  };
  const balance = summary?.balance ?? 0;

  return (
    <div className="flex-1 bg-stats-canvas">
      <main
        aria-busy={query.isFetching}
        className="relative mx-auto flex w-full max-w-[1200px] flex-col gap-3 px-3 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:px-5 md:pt-4"
      >
        <h1 className="sr-only">거래 내역</h1>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden transition-opacity duration-200 motion-reduce:transition-none ${
            query.isFetching ? "opacity-100" : "opacity-0"
          }`}
        >
          <span className="block h-full w-1/3 animate-[loading-bar_1.1s_ease-in-out_infinite] bg-fg/40 motion-reduce:animate-none" />
        </div>

        {categoriesQuery.error && (
          <LoadError
            message={categoriesQuery.error.message}
            onRetry={() => categoriesQuery.refetch()}
          />
        )}
        {query.error && !rangeError && !query.isFetchNextPageError && (
          <LoadError
            message={query.error.message}
            onRetry={() => query.refetch()}
          />
        )}

        <HistoryFilters
          range={range}
          rangeError={rangeError}
          categories={categories}
          categoryIds={categoryIds}
          isDefault={isDefault}
        />

        <dl className="grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-4">
          <Kpi
            compact
            label="검색 결과"
            value={kpiValue(latest && `${formatNumber(latest.totalCount)}건`)}
            detail={kpiDetail(
              latest &&
                formatRange(latest.params.from, latest.params.to, today),
            )}
          />
          <Kpi
            compact
            label="지출"
            value={kpiValue(summary && formatWon(summary.expense))}
            valueClassName={hasNoResult ? undefined : "text-expense"}
            detail={kpiDetail(
              summary && `${formatNumber(summary.expenseCount)}건`,
            )}
          />
          <Kpi
            compact
            label="수입"
            value={kpiValue(summary && formatWon(summary.income))}
            valueClassName={hasNoResult ? undefined : "text-income"}
            detail={kpiDetail(
              summary && `${formatNumber(summary.incomeCount)}건`,
            )}
          />
          <Kpi
            compact
            label="합산"
            value={kpiValue(summary && formatSignedWon(balance))}
            valueClassName={balance < 0 ? "text-danger" : undefined}
            detail={kpiDetail(summary && "조건 일치 전체 기준")}
          />
        </dl>

        <section
          aria-label="내역 목록"
          className={`${panelClassName} overflow-hidden`}
        >
          {hasNoResult ? (
            <p className="px-4 py-12 text-center text-[13px] text-fg-muted">
              {rangeError ?? "내역을 불러오지 못했습니다."}
            </p>
          ) : !latest ? (
            <HistoryListSkeleton />
          ) : (
            <div
              className={`transition-opacity duration-[180ms] motion-reduce:transition-none ${query.isPlaceholderData ? "opacity-55" : ""}`}
            >
              {items.length === 0 ? (
                <p className="px-4 py-12 text-center text-[13px] text-fg-muted">
                  조건에 맞는 내역이 없습니다.
                </p>
              ) : (
                <HistoryList
                  items={items}
                  grouped={latest.params.sort.startsWith("date")}
                  today={today}
                />
              )}
              {query.hasNextPage && (
                <div className="flex flex-col items-center gap-2 border-t border-line px-4 py-3">
                  {query.isFetchNextPageError && (
                    <p role="alert" className="text-[12px] text-danger">
                      {query.error?.message}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => query.fetchNextPage()}
                    disabled={query.isFetching}
                    className={`${secondaryButtonClassName} w-full tabular-nums sm:w-auto`}
                  >
                    {query.isFetchingNextPage
                      ? "불러오는 중…"
                      : `더 보기 (${formatNumber(remaining)}건 남음)`}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
      <TransactionDrawer followSavedDate={false} />
      <RecurringDrawer />
      <CategoryManagerDrawer />
    </div>
  );
}
