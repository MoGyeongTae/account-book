import { toMonthKey } from "../_lib/date";
import { useToday } from "../_lib/useToday";
import { useAppStore } from "./useAppStore";

/** 스토어의 null 기본값(오늘)을 실제 날짜로 풀어 준다. */
export function useCalendarView() {
  const today = useToday();
  const storedDate = useAppStore((state) => state.selectedDate);
  const storedMonth = useAppStore((state) => state.viewMonth);

  const selectedDate = storedDate ?? today;
  const viewMonth = storedMonth ?? toMonthKey(selectedDate);

  return { today, selectedDate, viewMonth };
}
