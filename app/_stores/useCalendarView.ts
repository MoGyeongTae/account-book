import { useBudgetSettings } from "../_features/budgets/queries";
import {
  budgetMonthOf,
  DEFAULT_CYCLE_START_DAY,
  isInPeriod,
  resolveBudgetPeriod,
} from "../_features/budgets/period";
import { useToday } from "../_lib/useToday";
import { useAppStore } from "./useAppStore";

/**
 * 스토어의 null 기본값(오늘)을 실제 날짜로 풀어 준다.
 * viewMonth는 예산 월이다. 예산 시작일이 25면 2026-12-26은 2027-01 예산 월(12.25 – 01.24)에 속한다.
 * 시작일을 아직 받지 못했으면(실연동 첫 로드) isCycleReady가 false이고 1일로 계산해 둔다.
 */
export function useCalendarView() {
  const today = useToday();
  const storedDate = useAppStore((state) => state.selectedDate);
  const storedMonth = useAppStore((state) => state.viewMonth);
  const settings = useBudgetSettings();

  const isCycleReady = settings.data !== undefined;
  const cycleStartDay = settings.data?.cycleStartDay ?? DEFAULT_CYCLE_START_DAY;
  const storedOrToday = storedDate ?? today;
  const viewMonth = storedMonth ?? budgetMonthOf(storedOrToday, cycleStartDay);
  const period = resolveBudgetPeriod(viewMonth, cycleStartDay);
  // 보던 예산 월을 둔 채 시작일을 바꾸면 고른 날이 새 기간 밖일 수 있다.
  // 그때는 오늘(기간 안이면) 또는 기간 첫날을 고른 것으로 본다.
  const selectedDate = isInPeriod(storedOrToday, period)
    ? storedOrToday
    : isInPeriod(today, period)
      ? today
      : period.from;

  return {
    today,
    selectedDate,
    viewMonth,
    cycleStartDay,
    isCycleReady,
    period,
  };
}
