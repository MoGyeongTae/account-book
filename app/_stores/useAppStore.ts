import { create } from "zustand";
import { addMonths, getToday, toMonthKey } from "../_lib/date";

interface AppState {
  /** 선택한 날짜 (YYYY-MM-DD). null이면 오늘. */
  selectedDate: string | null;
  /**
   * 캘린더에 보이는 달 (YYYY-MM). null이면 선택한 날짜의 달.
   * 예산 시작일과 무관하게 달력의 달이다. 요약·예산은 이 달의 예산 기간(resolveBudgetPeriod)을 쓴다.
   */
  viewMonth: string | null;
  setSelectedDate: (date: string | null) => void;
  shiftMonth: (delta: number) => void;
  goToday: () => void;
  reset: () => void;
}

const initialState = {
  selectedDate: null,
  viewMonth: null,
};

export const useAppStore = create<AppState>((set) => ({
  ...initialState,
  setSelectedDate: (selectedDate) =>
    set({
      selectedDate,
      viewMonth: selectedDate ? toMonthKey(selectedDate) : null,
    }),
  shiftMonth: (delta) =>
    set((state) => {
      const today = getToday();
      const current =
        state.viewMonth ?? toMonthKey(state.selectedDate ?? today);
      const viewMonth = addMonths(current, delta);
      const selectedDate =
        toMonthKey(today) === viewMonth ? today : `${viewMonth}-01`;
      return { viewMonth, selectedDate };
    }),
  goToday: () => set(initialState),
  reset: () => set(initialState),
}));
