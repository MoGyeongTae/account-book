/*
 * 예산 진행 계산. 화면과 무관한 순수 함수만 둔다.
 *
 * 정의
 *   - 사용률(usage)    = 지출 / 예산. 1을 넘으면 초과.
 *   - 경과율(elapsed)  = 오늘까지 지난 날 수 / 그 달의 날 수. 오늘을 포함한다(1일 = 1/31).
 *                        지난 달은 1, 다음 달 이후는 0.
 *   - 이번 달 상태
 *       초과(over)  지출 > 예산
 *       빠름(fast)  사용률 > 경과율  (지금 속도면 월말 전에 예산을 다 쓴다)
 *       여유(ok)    그 밖
 *   - 지난 달 결과: 지출 > 예산이면 초과(over), 아니면 달성(achieved)
 *   - 다음 달 이후: 상태 없음
 */

export type MonthTiming = "past" | "current" | "future";
export type BudgetStatus = "ok" | "fast" | "over" | "achieved";

/** month(YYYY-MM)가 today(YYYY-MM-DD) 기준으로 지난 달인지, 이번 달인지, 다음 달 이후인지 */
export function getMonthTiming(month: string, today: string): MonthTiming {
  const current = today.slice(0, 7);
  if (month < current) return "past";
  if (month > current) return "future";
  return "current";
}

/** YYYY-MM의 날 수 */
export function daysInMonth(month: string) {
  const [year, monthIndex] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();
}

/** 그 달의 경과율 (0 ~ 1) */
export function elapsedRatio(month: string, today: string) {
  const timing = getMonthTiming(month, today);
  if (timing === "past") return 1;
  if (timing === "future") return 0;
  return Number(today.slice(8, 10)) / daysInMonth(month);
}

/** 사용률. 예산이 0 이하면 0 */
export function usageRatio(spent: number, budget: number) {
  return budget > 0 ? Math.max(spent, 0) / budget : 0;
}

/** 표시용 퍼센트 정수. 버림이라 100% 미만은 100%로 보이지 않는다. */
export function usagePercent(spent: number, budget: number) {
  return Math.floor(usageRatio(spent, budget) * 100);
}

export function getBudgetStatus(
  timing: MonthTiming,
  usage: number,
  elapsed: number,
): BudgetStatus | null {
  if (timing === "future") return null;
  if (usage > 1) return "over";
  if (timing === "past") return "achieved";
  return usage > elapsed ? "fast" : "ok";
}

export type BudgetProgress = {
  timing: MonthTiming;
  /** 사용률 (0 ~ ∞) */
  usage: number;
  /** 화면 퍼센트 정수 */
  percent: number;
  /** 경과율. 이번 달에만 막대 위 눈금으로 쓴다. */
  elapsed: number;
  /** 예산 - 지출. 음수면 그만큼 초과 */
  remaining: number;
  status: BudgetStatus | null;
};

export function evaluateBudget({
  spent,
  budget,
  month,
  today,
}: {
  spent: number;
  budget: number;
  month: string;
  today: string;
}): BudgetProgress {
  const timing = getMonthTiming(month, today);
  const usage = usageRatio(spent, budget);
  const elapsed = elapsedRatio(month, today);
  return {
    timing,
    usage,
    percent: usagePercent(spent, budget),
    elapsed,
    remaining: budget - spent,
    status: getBudgetStatus(timing, usage, elapsed),
  };
}
