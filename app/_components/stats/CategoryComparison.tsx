"use client";

import {
  ArcElement,
  Chart,
  type ChartConfiguration,
  DoughnutController,
} from "chart.js";
import { useEffect, useRef, useState } from "react";
import {
  CATEGORY_COLORS,
  type CategoryColor,
  categoryDotClassName,
  categoryColor,
  getCategoryColor,
  isCategoryColor,
} from "../../_constants/categoryColors";
import type { TrendMonth } from "../../_features/stats/types";
import type { CategoryShare } from "../../_features/transactions/selectors";
import {
  formatCompactNumber,
  formatSignedWon,
  formatWon,
} from "../../_lib/format";
import EditCategoriesButton from "../categories/EditCategoriesButton";
import { type ThemeName, useThemeName } from "../theme/useThemeName";
import { LoadingLabel, Skeleton } from "../ui/Skeleton";
import { STATS_ROW_HEIGHT, formatRate, panelClassName } from "./format";

// 도넛에 필요한 것만 등록한다.
Chart.register(DoughnutController, ArcElement);

type Palette = {
  categories: Record<CategoryColor, string>;
  panel: string;
  empty: string;
};

function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => style.getPropertyValue(name).trim();
  const categories = {} as Record<CategoryColor, string>;
  for (const color of CATEGORY_COLORS) {
    categories[color] = read(categoryColor[color].cssVar);
  }
  return { categories, panel: read("--panel"), empty: read("--surface-hover") };
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** 도넛 조각 색·데이터를 제자리에서 바꾼다. 원본 설정(평범한 객체)에만 쓴다. */
function applyShares(
  chart: Chart<"doughnut">,
  shares: CategoryShare[],
  palette: Palette,
) {
  const isEmpty = shares.length === 0;
  const [dataset] = chart.data.datasets;
  chart.data.labels = isEmpty ? [""] : shares.map((share) => share.label);
  dataset.data = isEmpty ? [1] : shares.map((share) => share.amount);
  dataset.backgroundColor = isEmpty
    ? [palette.empty]
    : shares.map(
        (share) =>
          palette.categories[
            isCategoryColor(share.color) ? share.color : "slate"
          ],
      );
  dataset.hoverBackgroundColor = dataset.backgroundColor;
  dataset.borderColor = palette.panel;
  dataset.hoverBorderColor = palette.panel;
  dataset.borderWidth = isEmpty ? 0 : 2;
  dataset.borderRadius = isEmpty ? 0 : 4;
  dataset.hoverOffset = isEmpty ? 0 : 5;
  // chart.options(Proxy)를 펼쳐 넣지 않는다. 원본 설정에 평범한 값만 쓴다.
  const options = chart.config.options!;
  options.cutout = "72%";
  options.layout = { padding: 6 };
}

type Row = CategoryShare & {
  /** 이전 달 같은 카테고리 금액. 창의 첫 달이면 undefined */
  previous: number | undefined;
};

function buildRows(current: TrendMonth, previous: TrendMonth | undefined) {
  return current.expenseByCategory.map<Row>((share) => ({
    ...share,
    previous: previous
      ? (previous.expenseByCategory.find(
          (item) => item.categoryId === share.categoryId,
        )?.amount ?? 0)
      : undefined,
  }));
}

function Doughnut({
  shares,
  activeIndex,
  onActiveChange,
  chartRef,
}: {
  shares: CategoryShare[];
  activeIndex: number | null;
  onActiveChange: (index: number | null) => void;
  chartRef: React.RefObject<Chart<"doughnut"> | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useThemeName();
  const onActiveRef = useRef(onActiveChange);
  const emptyRef = useRef(shares.length === 0);
  const appliedRef = useRef<{ dataKey: string; theme: ThemeName } | null>(null);

  useEffect(() => {
    onActiveRef.current = onActiveChange;
  }, [onActiveChange]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const config: ChartConfiguration<"doughnut"> = {
      type: "doughnut",
      data: { labels: [], datasets: [{ data: [] }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "72%",
        animation: prefersReducedMotion()
          ? false
          : { duration: 240, easing: "easeOutCubic" },
        transitions: {
          resize: { animation: { duration: 0 } },
          active: { animation: { duration: 120 } },
        },
        plugins: { tooltip: { enabled: false }, legend: { display: false } },
        onHover: (_event, elements, chart) => {
          if (emptyRef.current) return;
          const index = elements[0]?.index ?? null;
          chart.canvas.style.cursor = index === null ? "" : "pointer";
          onActiveRef.current(index);
        },
      },
    };
    const chart = new Chart(canvas, config);
    chartRef.current = chart;
    return () => {
      chart.destroy();
      chartRef.current = null;
      appliedRef.current = null;
    };
  }, [chartRef]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    emptyRef.current = shares.length === 0;
    const dataKey = shares
      .map((share) => `${share.categoryId}:${share.color}:${share.amount}`)
      .join(",");
    const previous = appliedRef.current;
    appliedRef.current = { dataKey, theme };
    applyShares(chart, shares, readPalette());
    if (!previous || previous.theme !== theme) chart.update("none");
    else if (previous.dataKey !== dataKey) {
      chart.setActiveElements([]);
      chart.update(prefersReducedMotion() ? "none" : undefined);
    }
  }, [shares, theme, chartRef]);

  // 범례에서 고른 조각을 차트에도 강조한다(차트 위 호버는 Chart.js가 직접 처리).
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || shares.length === 0) return;
    const current = chart.getActiveElements()[0]?.index ?? null;
    if (current === activeIndex) return;
    chart.setActiveElements(
      activeIndex === null ? [] : [{ datasetIndex: 0, index: activeIndex }],
    );
    chart.update();
  }, [activeIndex, shares, chartRef]);

  return <canvas ref={canvasRef} aria-hidden="true" />;
}

/** 카테고리별 지출: 선택한 달 도넛 + 범례(금액·비중·지난달 대비). */
export default function CategoryComparison({
  monthLabel,
  previousLabel,
  current,
  previous,
}: {
  monthLabel: string;
  previousLabel: string;
  current: TrendMonth | undefined;
  previous: TrendMonth | undefined;
}) {
  const [active, setActive] = useState<{ month: string; index: number } | null>(
    null,
  );
  const chartRef = useRef<Chart<"doughnut"> | null>(null);
  const rows = current ? buildRows(current, previous) : [];
  const total = current?.expense ?? 0;
  // 달이 바뀌면 이전 달의 강조는 버린다.
  const activeIndex =
    active && active.month === current?.month && rows[active.index]
      ? active.index
      : null;
  const activeRow = activeIndex === null ? undefined : rows[activeIndex];
  const setActiveIndex = (index: number | null) => {
    if (!current) return;
    setActive((value) => {
      if (index === null) return value === null ? value : null;
      if (value?.month === current.month && value.index === index) return value;
      return { month: current.month, index };
    });
  };

  return (
    // 좁은 화면(도넛 위·범례 아래)은 5줄 높이를 미리 잡아 달을 바꿔도 아래가 밀리지 않게 한다.
    // sm+는 도넛(180px)이 높이를 정하므로 행 수와 상관없이 같은 높이다. lg+는 고정 높이.
    <section
      aria-labelledby="category-comparison-title"
      className={`${panelClassName} @container flex min-h-[450px] min-w-0 flex-col p-4 sm:min-h-0 md:p-5 ${STATS_ROW_HEIGHT}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <h2
            id="category-comparison-title"
            className="text-[15px] font-semibold whitespace-nowrap"
          >
            카테고리별 지출
          </h2>
          <EditCategoriesButton />
        </div>
        <span className="shrink-0 text-[12px] whitespace-nowrap text-fg-muted">
          {previous ? `${previousLabel} 대비` : "이전 달 비교 없음"}
        </span>
      </div>

      {!current ? (
        <div className="mt-4 flex min-h-0 flex-1 flex-col items-center justify-center gap-5 @[30rem]:flex-row">
          <span className="relative size-[180px] shrink-0">
            <span
              aria-hidden="true"
              className="absolute inset-0 animate-pulse rounded-full border-[22px] border-surface-hover motion-reduce:animate-none"
            />
          </span>
          <div className="flex w-full flex-col gap-3">
            {[0, 1, 2, 3].map((key) => (
              <div key={key} className="flex items-center gap-2.5">
                <Skeleton className="size-2.5 rounded-full" />
                <Skeleton className="h-4 w-14" />
                <Skeleton className="ml-auto h-4 w-20" />
                <Skeleton className="h-4 w-10" />
              </div>
            ))}
          </div>
          <LoadingLabel />
        </div>
      ) : (
        <div className="mt-4 flex min-h-0 flex-1 flex-col items-center justify-center gap-5 @[30rem]:flex-row">
          <div className="relative size-[180px] shrink-0">
            <Doughnut
              shares={current.expenseByCategory}
              activeIndex={activeIndex}
              onActiveChange={setActiveIndex}
              chartRef={chartRef}
            />
            <div
              aria-live="polite"
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center"
            >
              {rows.length === 0 ? (
                <>
                  <span className="text-[12px] text-fg-muted">
                    {monthLabel} 총 지출
                  </span>
                  <span className="mt-0.5 text-[18px] font-semibold tabular-nums">
                    0원
                  </span>
                </>
              ) : activeRow ? (
                <>
                  <span className="max-w-full truncate text-[12px] text-fg-secondary">
                    {activeRow.label}
                  </span>
                  <span className="mt-0.5 max-w-full truncate text-[15px] font-semibold tabular-nums">
                    {formatWon(activeRow.amount)}
                  </span>
                  <span className="mt-0.5 text-[11.5px] text-fg-muted tabular-nums">
                    전체의 {formatRate(activeRow.ratio)}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[12px] text-fg-muted">
                    {monthLabel} 총 지출
                  </span>
                  <span className="mt-0.5 text-[20px] font-semibold tracking-tight tabular-nums">
                    {formatCompactNumber(total)}원
                  </span>
                  <span className="mt-0.5 text-[11.5px] text-fg-muted tabular-nums">
                    {rows.length}개 카테고리
                  </span>
                </>
              )}
            </div>
          </div>

          {rows.length === 0 ? (
            <p className="w-full text-center text-[13px] text-fg-muted @[30rem]:text-left">
              {monthLabel} 지출 내역이 없습니다.
            </p>
          ) : (
            // 카테고리가 늘어나도 패널을 밀지 않고 목록 안에서 스크롤한다.
            // 행 강조 배경(-mx-2)이 잘리지 않게 좌우 여백을 목록에 준다.
            <ul
              className="-mx-2 flex min-h-0 w-[calc(100%+1rem)] min-w-0 flex-col overflow-y-auto px-2"
              onMouseLeave={() => setActiveIndex(null)}
            >
              {rows.map((row, index) => {
                const isActive = index === activeIndex;
                const delta =
                  row.previous === undefined
                    ? undefined
                    : row.amount - row.previous;
                return (
                  <li key={row.categoryId}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onFocus={() => setActiveIndex(index)}
                      onBlur={() => setActiveIndex(null)}
                      aria-label={`${row.label} ${formatWon(row.amount)}, 전체의 ${formatRate(row.ratio)}${
                        delta === undefined
                          ? ""
                          : `, ${previousLabel} 대비 ${formatSignedWon(delta)}`
                      }`}
                      className={`-mx-2 grid w-[calc(100%+1rem)] grid-cols-[auto_minmax(0,1fr)_auto_3rem_5.5rem] items-center gap-x-2.5 rounded-md px-2 py-2 text-left text-[13px] transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none ${
                        isActive ? "bg-surface-hover" : ""
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`${categoryDotClassName} ${getCategoryColor(row.color).bgClass}`}
                      />
                      <span className="truncate text-fg">{row.label}</span>
                      <span className="text-right text-fg tabular-nums">
                        {formatWon(row.amount)}
                      </span>
                      <span className="text-right text-fg-muted tabular-nums">
                        {formatRate(row.ratio)}
                      </span>
                      <span
                        className={`text-right text-[12px] whitespace-nowrap tabular-nums ${
                          delta === undefined || delta === 0
                            ? "text-fg-muted"
                            : delta > 0
                              ? "text-expense"
                              : "text-income"
                        }`}
                      >
                        {delta === undefined ? "-" : formatSignedWon(delta)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
