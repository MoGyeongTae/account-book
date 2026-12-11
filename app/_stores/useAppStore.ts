import { create } from "zustand";
import {
  budgetMonthOf,
  isInPeriod,
  resolveBudgetPeriod,
} from "../_features/budgets/period";
import { addMonths, getToday } from "../_lib/date";

interface AppState {
  /** 선택한 날짜 (YYYY-MM-DD). null이면 오늘. */
  selectedDate: string | null;
  /** 보고 있는 예산 월 (YYYY-MM). null이면 선택한 날짜가 속한 예산 월. */
  viewMonth: string | null;
  /** 날짜를 고르면 그 날짜가 속한 예산 월로 따라간다. */
  setSelectedDate: (date: string | null) => void;
  /** 예산 월을 옮긴다. 오늘이 그 기간 안이면 오늘, 아니면 기간 첫날을 고른다. */
  shiftMonth: (delta: number, cycleStartDay: number) => void;
  goToday: () => void;
  reset: () => void;
}

const initialState = {
  selectedDate: null,
  viewMonth: null,
};

export const useAppStore = create<AppState>((set) => ({
  ...initialState,
  setSelectedDate: (selectedDate) => set({ selectedDate, viewMonth: null }),
  shiftMonth: (delta, cycleStartDay) =>
    set((state) => {
      const today = getToday();
      const current =
        state.viewMonth ??
        budgetMonthOf(state.selectedDate ?? today, cycleStartDay);
      const viewMonth = addMonths(current, delta);
      const period = resolveBudgetPeriod(viewMonth, cycleStartDay);
      const selectedDate = isInPeriod(today, period) ? today : period.from;
      return { viewMonth, selectedDate };
    }),
  goToday: () => set(initialState),
  reset: () => set(initialState),
}));
