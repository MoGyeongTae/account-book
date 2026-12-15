"use client";

import { useRecurringFilters } from "../../_features/recurring/useRecurringFilters";
import { useSummaryTrend } from "../../_features/stats/queries";
import { TREND_MONTHS } from "../../_features/stats/types";
import { formatMonthLabel, formatMonthShort } from "../../_lib/date";
import { formatWon } from "../../_lib/format";
import {
  type StatsChartMode,
  useStatsStore,
  useStatsView,
} from "../../_stores";
import CategoryManagerDrawer from "../categories/CategoryManagerDrawer";
import RecurringFilterToggles from "../home/RecurringFilterToggles";
import LoadError from "../ui/LoadError";
import MonthStepper from "../ui/MonthStepper";
import SegmentedControl from "../ui/SegmentedControl";
import CategoryComparison from "./CategoryComparison";
import StatsSummary from "./StatsSummary";
import TrendChart from "./TrendChart";
import TrendFacts from "./TrendFacts";
import { STATS_ROW_HEIGHT, formatMonthRange, panelClassName } from "./format";
import { LoadingLabel, Skeleton } from "../ui/Skeleton";

const CHART_MODES = [
  { value: "expense", label: "지출만" },
  { value: "both", label: "지출·수입" },
] as const satisfies readonly { value: StatsChartMode; label: string }[];

function LegendSwatch({
  className,
  label,
}: {
  className: string;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className={`size-2 rounded-[2px] ${className}`}
      />
      {label}
    </span>
  );
}

export default function StatsWorkspace() {
  const { endMonth, selectedMonth, cycleStartDay, period } = useStatsView();
  const selectMonth = useStatsStore((state) => state.selectMonth);
  const shiftMonth = useStatsStore((state) => state.shiftMonth);
  const goToday = useStatsStore((state) => state.goToday);
  const chartMode = useStatsStore((state) => state.chartMode);
  const setChartMode = useStatsStore((state) => state.setChartMode);
  const filters = useRecurringFilters();

  const trendQuery = useSummaryTrend(endMonth, TREND_MONTHS, filters);
  const trend = trendQuery.data;
  // 창을 옮기는 동안(placeholder) 이전 창이 남아 있으면 선택한 달이 없을 수 있다.
  const items = trend?.items ?? [];
  const selectedIndex = items.findIndex((item) => item.month === selectedMonth);
  const current = selectedIndex >= 0 ? items[selectedIndex] : undefined;
  const previous = selectedIndex > 0 ? items[selectedIndex - 1] : undefined;
  const isFirstOfWindow = selectedIndex === 0;
  const monthLabel = formatMonthShort(selectedMonth);
  const previousLabel = previous
    ? formatMonthShort(previous.month, selectedMonth)
    : "지난달";
  // 응답의 기간이 서버가 실제로 집계한 기간이다. 받기 전에는 시작일로 계산한 기간.
  const shownPeriod = current?.period ?? period;
  const shownCycleStartDay = trend?.cycleStartDay ?? cycleStartDay;
  const hasBudget = chartMode === "expense" && current?.budgetAmount != null;

  return (
    <div className="flex-1 bg-stats-canvas">
      <div
        aria-busy={trendQuery.isFetching}
        className="relative mx-auto flex w-full max-w-[1200px] flex-col gap-3 px-3 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:px-5 md:pt-4"
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden transition-opacity duration-200 motion-reduce:transition-none ${
            trendQuery.isFetching ? "opacity-100" : "opacity-0"
          }`}
        >
          <span className="block h-full w-1/3 animate-[loading-bar_1.1s_ease-in-out_infinite] bg-fg/40 motion-reduce:animate-none" />
        </div>

        {trendQuery.error && (
          <LoadError
            message={trendQuery.error.message}
            onRetry={() => trendQuery.refetch()}
          />
        )}

        {/* 달 이동 · 오늘 | 고정 지출/수입 포함. 좁으면 스위치가 다음 줄 오른쪽으로 */}
        <div
          className={`${panelClassName} flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 px-2 py-1.5 md:px-3 md:py-2`}
        >
          <MonthStepper
            month={selectedMonth}
            cycleStartDay={shownCycleStartDay}
            period={shownPeriod}
            onShift={shiftMonth}
            onToday={goToday}
          />
          <div className="ml-auto pr-2 md:pr-0">
            <RecurringFilterToggles buttonClassName="h-10 lg:h-8" />
          </div>
        </div>

        <StatsSummary
          monthLabel={monthLabel}
          months={trend?.months ?? TREND_MONTHS}
          current={current}
          previous={isFirstOfWindow ? undefined : previous}
          averageExpense={trend?.stats.averageExpense}
        />

        {/* lg+: 월별 추이 | 카테고리별 지출 한 줄, 같은 고정 높이(달을 바꿔도 크기가 그대로). 그보다 좁으면 위아래로 */}
        <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-[1.25fr_1fr]">
          <section
            aria-labelledby="trend-chart-title"
            className={`${panelClassName} flex min-w-0 flex-col px-4 pt-4 pb-3 md:px-5 md:pt-5 md:pb-4 ${STATS_ROW_HEIGHT}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex min-w-0 items-baseline gap-2">
                <h2
                  id="trend-chart-title"
                  className="text-[15px] font-semibold"
                >
                  월별 추이
                </h2>
                {items.length > 0 && (
                  <span className="text-[12px] text-fg-muted tabular-nums">
                    {formatMonthRange(
                      items[0].month,
                      items[items.length - 1].month,
                    )}
                  </span>
                )}
              </div>
              <div className="w-[11.5rem]">
                <SegmentedControl
                  name="stats-chart-mode"
                  legend="차트 구성"
                  value={chartMode}
                  options={CHART_MODES}
                  onChange={setChartMode}
                />
              </div>
            </div>
            {/* 예산 유무와 상관없이 한 줄 고정: 줄바꿈으로 차트 높이가 바뀌지 않게 한다. */}
            <div className="mt-2 mb-3 flex h-4 flex-nowrap items-center gap-x-3 overflow-hidden text-[12px] leading-4 whitespace-nowrap text-fg-muted">
              <LegendSwatch className="bg-chart-expense" label="지출" />
              {chartMode === "both" && (
                <LegendSwatch className="bg-chart-income" label="수입" />
              )}
              {hasBudget && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="w-3 border-t border-dashed border-chart-budget"
                  />
                  {monthLabel} 예산
                </span>
              )}
              <span className="ml-auto shrink-0">막대를 눌러 달 선택</span>
            </div>

            {/* 좁은 화면은 고정 높이, lg+는 고정 높이 패널의 남은 공간. 달을 바꿔도 캔버스 크기가 그대로다. */}
            <div className="relative h-[220px] shrink-0 md:h-[260px] lg:h-auto lg:min-h-0 lg:flex-1">
              {items.length > 0 ? (
                <TrendChart
                  items={items}
                  selectedIndex={selectedIndex}
                  mode={chartMode}
                  onSelect={selectMonth}
                />
              ) : (
                <>
                  <Skeleton className="absolute inset-0 rounded-md" />
                  <LoadingLabel />
                </>
              )}
            </div>

            {/* 스크린 리더용 표 */}
            {items.length > 0 && (
              <table className="sr-only">
                <caption>월별 지출·수입·예산</caption>
                <thead>
                  <tr>
                    <th scope="col">달</th>
                    <th scope="col">지출</th>
                    <th scope="col">수입</th>
                    <th scope="col">예산</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.month}>
                      <th scope="row">{formatMonthLabel(item.month)}</th>
                      <td>{formatWon(item.expense)}</td>
                      <td>{formatWon(item.income)}</td>
                      <td>
                        {item.budgetAmount === null
                          ? "미설정"
                          : formatWon(item.budgetAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <CategoryComparison
            monthLabel={monthLabel}
            previousLabel={previousLabel}
            current={current}
            previous={isFirstOfWindow ? undefined : previous}
          />
        </div>

        <TrendFacts trend={trend} monthLabel={monthLabel} current={current} />
      </div>
      <CategoryManagerDrawer />
    </div>
  );
}
