import { useBudgetSettings } from "../_features/budgets/queries";
import {
  DEFAULT_CYCLE_START_DAY,
  resolveBudgetPeriod,
} from "../_features/budgets/period";
import { toMonthKey } from "../_lib/date";
import { useToday } from "../_lib/useToday";
import { useAppStore } from "./useAppStore";

/**
 * 스토어의 null 기본값(오늘)을 실제 날짜로 풀어 준다.
 * viewMonth는 달력의 달(오늘이 2026-12-26이면 2026-12)이고, period는 그 달의 예산 기간이다.
 * 시작일이 25면 2026-12의 기간은 11.25 – 12.24이다.
 * 시작일을 아직 받지 못했으면(실연동 첫 로드) isCycleReady가 false이고 1일로 계산해 둔다.
 */
export function useCalendarView() {
  const today = useToday();
  const storedDate = useAppStore((state) => state.selectedDate);
  const storedMonth = useAppStore((state) => state.viewMonth);
  const settings = useBudgetSettings();

  const isCycleReady = settings.data !== undefined;
  const cycleStartDay = settings.data?.cycleStartDay ?? DEFAULT_CYCLE_START_DAY;
  const selectedDate = storedDate ?? today;
  const viewMonth = storedMonth ?? toMonthKey(selectedDate);
  const period = resolveBudgetPeriod(viewMonth, cycleStartDay);

  return {
    today,
    selectedDate,
    viewMonth,
    cycleStartDay,
    isCycleReady,
    period,
  };
}
