"use client";

import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  type ChartConfiguration,
  LinearScale,
  type Plugin,
  Tooltip,
  type TooltipItem,
  type UpdateMode,
} from "chart.js";
import { useEffect, useRef } from "react";
import type { TrendMonth } from "../../_features/stats/types";
import type { StatsChartMode } from "../../_stores/useStatsView";
import { formatMonthLabel } from "../../_lib/date";
import {
  formatCompactNumber,
  formatSignedWon,
  formatWon,
} from "../../_lib/format";
import { type ThemeName, useThemeName } from "../theme/useThemeName";

// 막대 차트에 필요한 것만 등록한다(나머지 컨트롤러·스케일·플러그인은 번들에서 빠진다).
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

type Palette = {
  expense: string;
  expenseMuted: string;
  expenseHover: string;
  income: string;
  incomeMuted: string;
  incomeHover: string;
  budget: string;
  budgetBg: string;
  grid: string;
  fg: string;
  fgSecondary: string;
  fgMuted: string;
  canvas: string;
  panel: string;
  line: string;
};

/** globals.css의 팔레트를 읽는다. 테마가 바뀌면 다시 읽는다(캔버스는 CSS 변수를 직접 못 쓴다). */
function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return {
    expense: read("--chart-expense"),
    expenseMuted: read("--chart-expense-muted"),
    expenseHover: read("--chart-expense-hover"),
    income: read("--chart-income"),
    incomeMuted: read("--chart-income-muted"),
    incomeHover: read("--chart-income-hover"),
    budget: read("--chart-budget"),
    budgetBg: read("--chart-budget-bg"),
    grid: read("--chart-grid"),
    fg: read("--fg"),
    fgSecondary: read("--fg-secondary"),
    fgMuted: read("--fg-muted"),
    canvas: read("--canvas"),
    panel: read("--panel"),
    line: read("--line"),
  };
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** 데이터가 바뀔 때(구간 전환, 창 이동)만 쓰는 짧은 전환 */
const DATA_TRANSITION_MS = 240;
/** 선택한 달이 바뀔 때 색만 바뀌는 전환 */
const SELECT_TRANSITION_MS = 200;
/**
 * 선택 변경용 사용자 전환 모드(options.transitions.select). Chart.js는 transitions의
 * 어떤 이름이든 update(mode)로 받지만 타입은 내장 모드만 적어 두어 넓혀 준다.
 */
const SELECT_MODE = "select" as UpdateMode;
/** 지출만: 예산 태그가 들어갈 오른쪽 여백 */
const BUDGET_TAG_GUTTER = 64;

type ChartState = {
  items: TrendMonth[];
  selectedIndex: number;
  mode: StatsChartMode;
  palette: Palette;
  fontFamily: string;
};

function monthLabels(items: TrendMonth[]) {
  const crossesYear =
    items.length > 0 &&
    items[0].month.slice(0, 4) !== items[items.length - 1].month.slice(0, 4);
  return items.map((item, index) => {
    const label = `${Number(item.month.slice(5, 7))}월`;
    // 해가 바뀌는 창이면 첫 달과 1월에 연도를 둘째 줄로 붙인다.
    if (crossesYear && (index === 0 || item.month.endsWith("-01"))) {
      return [label, item.month.slice(0, 4)];
    }
    return label;
  });
}

function pick<T>(length: number, selectedIndex: number, on: T, off: T) {
  return Array.from({ length }, (_, index) =>
    index === selectedIndex ? on : off,
  );
}

/** 이 창에서 가장 큰 예산. 선택이 바뀌어도 y축 최대가 바뀌지 않도록 창 전체로 잡는다. */
function maxBudget(items: TrendMonth[]) {
  return items.reduce((max, item) => Math.max(max, item.budgetAmount ?? 0), 0);
}

/** state를 차트 설정에 반영한다. 데이터·색·축 강조를 모두 다시 쓰지만 차트는 그대로 둔다. */
function applyState(chart: Chart<"bar">, state: ChartState) {
  const { items, selectedIndex, mode, palette, fontFamily } = state;
  const length = items.length;
  const isExpenseOnly = mode === "expense";
  const hasBudget = isExpenseOnly && items.some((item) => item.budgetAmount);

  chart.data.labels = monthLabels(items);
  const [expenseSet, incomeSet] = chart.data.datasets;
  expenseSet.data = items.map((item) => item.expense);
  expenseSet.backgroundColor = pick(
    length,
    selectedIndex,
    palette.expense,
    palette.expenseMuted,
  );
  expenseSet.hoverBackgroundColor = pick(
    length,
    selectedIndex,
    palette.expense,
    palette.expenseHover,
  );
  expenseSet.borderRadius = isExpenseOnly ? 6 : 5;
  expenseSet.maxBarThickness = isExpenseOnly ? 56 : 28;

  incomeSet.data = items.map((item) => item.income);
  incomeSet.hidden = isExpenseOnly;
  incomeSet.backgroundColor = pick(
    length,
    selectedIndex,
    palette.income,
    palette.incomeMuted,
  );
  incomeSet.hoverBackgroundColor = pick(
    length,
    selectedIndex,
    palette.income,
    palette.incomeHover,
  );
  incomeSet.borderRadius = 5;
  incomeSet.maxBarThickness = 28;

  // chart.options는 스크립트 옵션을 차트 문맥으로 푸는 Chart.js 프록시다. 그 값을 펼쳐(...) 다시 넣으면
  // 하위 프록시(ticks.major·font 등)가 설정 안에 쌓이고, 다음 업데이트 때 Chart.js가 그 프록시를
  // 스코프로 읽다가 '_scriptable' 함수를 스크립트 옵션으로 호출해 `name.startsWith is not a function`으로
  // 죽는다. 그래서 원본 설정 객체(chart.config.options)에 평범한 값만 쓴다.
  const options = chart.config.options!;
  options.layout = {
    padding: {
      top: isExpenseOnly ? 22 : 8,
      right: hasBudget ? BUDGET_TAG_GUTTER : 4,
    },
  };
  const x = options.scales!.x!;
  x.ticks = {
    padding: 6,
    color: (ctx) =>
      ctx.index === selectedIndex ? palette.fg : palette.fgMuted,
    font: (ctx) => ({
      family: fontFamily,
      size: 12,
      weight: ctx.index === selectedIndex ? 600 : 400,
    }),
  };
  const y = options.scales!.y!;
  y.display = !isExpenseOnly;
  y.suggestedMax = isExpenseOnly ? maxBudget(items) : undefined;
  y.grid = { color: palette.grid };
  y.ticks = {
    maxTicksLimit: 5,
    padding: 6,
    callback: (value) => formatCompactNumber(Number(value)),
    color: palette.fgMuted,
    font: { family: fontFamily, size: 11 },
  };
  // 지출만에서는 y축을 숨기지만 격자는 그린다(위쪽 값 표시가 축을 대신한다).
  y.border = { display: false };

  const tooltip = options.plugins!.tooltip!;
  tooltip.enabled = !isExpenseOnly;
  tooltip.backgroundColor = palette.canvas;
  // 범례 견본 테두리(기본 흰색)를 툴팁 배경과 같게 해 다크에서도 보이지 않게 한다.
  tooltip.multiKeyBackground = palette.canvas;
  tooltip.borderColor = palette.line;
  tooltip.titleColor = palette.fg;
  tooltip.bodyColor = palette.fgSecondary;
  tooltip.footerColor = palette.fg;
  tooltip.titleFont = { family: fontFamily, size: 12, weight: 600 };
  tooltip.bodyFont = { family: fontFamily, size: 12 };
  tooltip.footerFont = { family: fontFamily, size: 12, weight: 600 };
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

export default function TrendChart({
  items,
  selectedIndex,
  mode,
  onSelect,
}: {
  items: TrendMonth[];
  selectedIndex: number;
  mode: StatsChartMode;
  onSelect: (month: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart<"bar"> | null>(null);
  const stateRef = useRef<ChartState | null>(null);
  const onSelectRef = useRef(onSelect);
  const theme = useThemeName();
  const appliedRef = useRef<{
    dataKey: string;
    selectedIndex: number;
    theme: ThemeName;
  } | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // 차트는 한 번만 만든다. 이후 변경은 모두 같은 인스턴스를 제자리 업데이트한다.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // 지출만: 막대 위 축약 금액
    const valueLabels: Plugin<"bar"> = {
      id: "valueLabels",
      afterDatasetsDraw(chart) {
        const state = stateRef.current;
        if (!state || state.mode !== "expense") return;
        const { ctx } = chart;
        const meta = chart.getDatasetMeta(0);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        meta.data.forEach((bar, index) => {
          const value = state.items[index]?.expense ?? 0;
          const isSelected = index === state.selectedIndex;
          ctx.fillStyle = isSelected ? state.palette.fg : state.palette.fgMuted;
          ctx.font = `${isSelected ? 600 : 500} 11px ${state.fontFamily}`;
          const text = formatCompactNumber(value);
          // 예산 점선이 글자를 지나가도 읽히도록 배경색으로 살짝 덮는다.
          const width = ctx.measureText(text).width + 4;
          const fill = ctx.fillStyle;
          ctx.fillStyle = state.palette.panel;
          ctx.fillRect(bar.x - width / 2, bar.y - 18, width, 13);
          ctx.fillStyle = fill;
          ctx.fillText(text, bar.x, bar.y - 5);
        });
        ctx.restore();
      },
    };

    // 지출만: 선택한 달 예산 점선 + 오른쪽 여백의 '예산 N만' 태그
    const budgetGuide: Plugin<"bar"> = {
      id: "budgetGuide",
      afterDatasetsDraw(chart) {
        const state = stateRef.current;
        if (!state || state.mode !== "expense") return;
        const budget = state.items[state.selectedIndex]?.budgetAmount;
        if (!budget) return;
        const { ctx, chartArea } = chart;
        const y = Math.round(chart.scales.y.getPixelForValue(budget)) + 0.5;
        ctx.save();
        ctx.strokeStyle = state.palette.budget;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(chartArea.left, y);
        ctx.lineTo(chartArea.right + 4, y);
        ctx.stroke();
        ctx.setLineDash([]);

        const text = `예산 ${formatCompactNumber(budget)}`;
        ctx.font = `600 11px ${state.fontFamily}`;
        const width = Math.ceil(ctx.measureText(text).width) + 10;
        const height = 18;
        const left = Math.min(chartArea.right + 6, chart.width - width - 1);
        ctx.fillStyle = state.palette.budgetBg;
        roundedRect(ctx, left, y - height / 2, width, height, 4);
        ctx.fillStyle = state.palette.budget;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(text, left + 5, y + 0.5);
        ctx.restore();
      },
    };

    const config: ChartConfiguration<"bar"> = {
      type: "bar",
      data: {
        labels: [],
        datasets: [
          {
            label: "지출",
            data: [],
            borderSkipped: "start",
            categoryPercentage: 0.62,
            barPercentage: 0.9,
          },
          {
            label: "수입",
            data: [],
            borderSkipped: "start",
            categoryPercentage: 0.62,
            barPercentage: 0.9,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        // 기본(데이터 변경) 전환. 첫 그림과 테마 변경은 update("none")로 바로 그린다.
        animation: prefersReducedMotion()
          ? false
          : { duration: DATA_TRANSITION_MS, easing: "easeOutCubic" },
        transitions: {
          // 창 크기 변경은 전환 없이 바로 다시 그린다.
          resize: { animation: { duration: 0 } },
          // 선택 변경: 위치·높이(x, y 등 숫자)는 즉시, 색만 부드럽게.
          [SELECT_MODE]: {
            animation: {
              duration: SELECT_TRANSITION_MS,
              easing: "easeOutQuad",
            },
            animations: {
              numbers: false,
              colors: {
                type: "color",
                properties: ["backgroundColor", "borderColor"],
              },
            },
          },
          active: { animation: { duration: 120 } },
        },
        interaction: { mode: "index", intersect: false },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
          },
          // 눈금·격자 색과 글꼴은 applyState가 채운다.
          y: {
            beginAtZero: true,
            grace: "8%",
            border: { display: false },
          },
        },
        plugins: {
          tooltip: {
            borderWidth: 1,
            cornerRadius: 6,
            padding: 10,
            boxWidth: 8,
            boxHeight: 8,
            boxPadding: 4,
            usePointStyle: false,
            caretSize: 0,
            callbacks: {
              title: (tooltipItems) => {
                const item = stateRef.current?.items[tooltipItems[0].dataIndex];
                return item ? formatMonthLabel(item.month) : "";
              },
              label: (tooltipItem: TooltipItem<"bar">) =>
                ` ${tooltipItem.dataset.label} ${formatWon(Number(tooltipItem.raw))}`,
              // 막대는 선택 여부로 흐린 색일 수 있어, 범례 견본은 늘 계열의 진한 색으로.
              labelColor: (tooltipItem) => {
                const palette = stateRef.current?.palette;
                const color =
                  tooltipItem.datasetIndex === 0
                    ? palette?.expense
                    : palette?.income;
                return {
                  backgroundColor: color ?? "",
                  borderColor: color ?? "",
                  borderWidth: 0,
                  borderRadius: 2,
                };
              },
              footer: (tooltipItems) => {
                const item = stateRef.current?.items[tooltipItems[0].dataIndex];
                return item ? `순저축 ${formatSignedWon(item.balance)}` : "";
              },
            },
          },
        },
        onClick: (event, _elements, chart) => {
          const [hit] = chart.getElementsAtEventForMode(
            event as unknown as Event,
            "index",
            { intersect: false },
            false,
          );
          const item = hit && stateRef.current?.items[hit.index];
          if (item) onSelectRef.current(item.month);
        },
        onHover: (event, elements, chart) => {
          chart.canvas.style.cursor = elements.length > 0 ? "pointer" : "";
        },
      },
      plugins: [budgetGuide, valueLabels],
    };

    const chart = new Chart(canvas, config);
    chartRef.current = chart;
    return () => {
      chart.destroy();
      chartRef.current = null;
      appliedRef.current = null;
    };
  }, []);

  // 무엇이 바뀌었는지에 따라 업데이트 모드를 고른다.
  //  - 데이터(값·창·구간)가 바뀜: 짧은 전환(240ms). 동작 줄이기면 즉시.
  //  - 테마만 바뀜: 즉시 다시 칠한다('none').
  //  - 선택한 달만 바뀜: 'select' 전환. 높이·위치는 그대로, 색만 200ms.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const state: ChartState = {
      items,
      selectedIndex,
      mode,
      palette: readPalette(),
      fontFamily: getComputedStyle(document.body).fontFamily,
    };
    stateRef.current = state;
    const dataKey = `${mode}|${items
      .map(
        (item) =>
          `${item.month}:${item.expense}:${item.income}:${item.budgetAmount}`,
      )
      .join(",")}`;
    const previous = appliedRef.current;
    appliedRef.current = { dataKey, selectedIndex, theme };
    applyState(chart, state);

    const reduce = prefersReducedMotion();
    if (!previous) {
      chart.update("none");
    } else if (previous.dataKey !== dataKey) {
      chart.update(reduce ? "none" : undefined);
    } else if (previous.theme !== theme) {
      chart.update("none");
    } else if (previous.selectedIndex !== selectedIndex) {
      chart.update(reduce ? "none" : SELECT_MODE);
    }
  }, [items, selectedIndex, mode, theme]);

  const selected = items[selectedIndex];
  const move = (delta: number) => {
    const next = items[selectedIndex + delta];
    if (next) onSelect(next.month);
  };

  return (
    <div
      tabIndex={0}
      role="group"
      aria-roledescription="월별 막대 차트"
      aria-label={`월별 ${mode === "expense" ? "지출" : "지출과 수입"}. 선택한 달 ${
        selected ? formatMonthLabel(selected.month) : ""
      }. 왼쪽·오른쪽 화살표로 달을 바꿉니다.`}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          move(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          move(1);
        }
      }}
      className="relative h-[220px] w-full rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fg md:h-[260px] lg:h-[280px]"
    >
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
