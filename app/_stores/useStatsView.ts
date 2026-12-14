import { create } from "zustand";
import { useBudgetSettings } from "../_features/budgets/queries";
import {
  DEFAULT_CYCLE_START_DAY,
  resolveBudgetPeriod,
} from "../_features/budgets/period";
import { TREND_MONTHS } from "../_features/stats/types";
import { addMonths, getToday, toMonthKey } from "../_lib/date";
import { useToday } from "../_lib/useToday";

/*
 * 통계 화면의 달 선택. 홈 캘린더의 달과는 따로 움직인다.
 *
 *   endMonth       차트 창(최근 6개월)의 마지막 달. null이면 오늘이 속한 달.
 *   selectedMonth  요약·카테고리 비교가 보여 주는 달. null이면 endMonth.
 *
 * - 막대를 누르면 selectedMonth만 바뀌고 창은 그대로다(차트 데이터가 같으므로 막대 높이가 움직이지 않는다).
 * - < > 는 선택한 달을 한 달씩 옮긴다. 창 안에서는 창이 그대로이고, 창 밖으로 나갈 때만
 *   그 달이 보이도록 창을 한 달 민다.
 * - '오늘'은 둘 다 오늘이 속한 달로 되돌린다.
 */

/** 지출만 / 지출·수입 */
export type StatsChartMode = "expense" | "both";

type StatsState = {
  endMonth: string | null;
  selectedMonth: string | null;
  chartMode: StatsChartMode;
  setChartMode: (mode: StatsChartMode) => void;
  selectMonth: (month: string) => void;
  shiftMonth: (delta: number) => void;
  goToday: () => void;
};

const initialState = { endMonth: null, selectedMonth: null };

export const useStatsStore = create<StatsState>((set) => ({
  ...initialState,
  chartMode: "expense",
  setChartMode: (chartMode) => set({ chartMode }),
  selectMonth: (month) =>
    set((state) => ({
      selectedMonth: month,
      endMonth: state.endMonth ?? toMonthKey(getToday()),
    })),
  shiftMonth: (delta) =>
    set((state) => {
      const end = state.endMonth ?? toMonthKey(getToday());
      const selected = addMonths(state.selectedMonth ?? end, delta);
      const start = addMonths(end, -(TREND_MONTHS - 1));
      let endMonth = end;
      if (selected > end) endMonth = selected;
      else if (selected < start)
        endMonth = addMonths(selected, TREND_MONTHS - 1);
      return { selectedMonth: selected, endMonth };
    }),
  goToday: () => set(initialState),
}));

/** 스토어의 null 기본값(오늘)을 실제 달로 풀어 준다. */
export function useStatsView() {
  const today = useToday();
  const storedEnd = useStatsStore((state) => state.endMonth);
  const storedSelected = useStatsStore((state) => state.selectedMonth);
  const settings = useBudgetSettings();

  const isCycleReady = settings.data !== undefined;
  const cycleStartDay = settings.data?.cycleStartDay ?? DEFAULT_CYCLE_START_DAY;
  const endMonth = storedEnd ?? toMonthKey(today);
  const selectedMonth = storedSelected ?? endMonth;
  const period = resolveBudgetPeriod(selectedMonth, cycleStartDay);

  return {
    today,
    endMonth,
    selectedMonth,
    cycleStartDay,
    isCycleReady,
    period,
  };
}
