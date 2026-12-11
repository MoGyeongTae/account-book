/*
 * 예산 월 기간. 화면과 무관한 순수 함수만 둔다.
 * 서버(account-book-server src/common/date-only.ts resolveBudgetPeriod)와 같은 규칙이다.
 *
 *   시작일 1      그 달 1일 ~ 말일                 2026-12 → 2026-12-01 ~ 2026-12-31
 *   시작일 2 ~ 28 전달 시작일 ~ 그 달 (시작일-1)일  2026-12, 25 → 2026-11-25 ~ 2026-12-24
 *                                                  2026-01, 25 → 2025-12-25 ~ 2026-01-24
 * 예산 월 이름은 기간이 끝나는 달이다. 날짜는 YYYY-MM-DD 문자열로만 다룬다(UTC 자정 기준 계산).
 */

export const CYCLE_START_DAY_MIN = 1;
export const CYCLE_START_DAY_MAX = 28;
export const DEFAULT_CYCLE_START_DAY = 1;

/** 양 끝 포함 */
export type BudgetPeriod = { from: string; to: string };

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatUtcDate(date: Date) {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function parseUtcDate(date: string) {
  const match = DATE_PATTERN.exec(date);
  if (!match) throw new RangeError(`date는 YYYY-MM-DD여야 합니다: ${date}`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function isValidCycleStartDay(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= CYCLE_START_DAY_MIN &&
    value <= CYCLE_START_DAY_MAX
  );
}

/** 예산 월(YYYY-MM)이 덮는 날짜 범위 */
export function resolveBudgetPeriod(
  month: string,
  startDay: number,
): BudgetPeriod {
  const match = MONTH_PATTERN.exec(month);
  if (!match) throw new RangeError(`month는 YYYY-MM이어야 합니다: ${month}`);
  if (!isValidCycleStartDay(startDay)) {
    throw new RangeError(`startDay는 1 ~ 28 정수여야 합니다: ${startDay}`);
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;

  if (startDay === 1) {
    return {
      from: formatUtcDate(new Date(Date.UTC(year, monthIndex, 1))),
      to: formatUtcDate(new Date(Date.UTC(year, monthIndex + 1, 0))),
    };
  }
  return {
    from: formatUtcDate(new Date(Date.UTC(year, monthIndex - 1, startDay))),
    to: formatUtcDate(new Date(Date.UTC(year, monthIndex, startDay - 1))),
  };
}

/** 날짜(YYYY-MM-DD)가 속한 예산 월. 시작일 이후 날짜는 다음 달 예산 월이다. */
export function budgetMonthOf(date: string, startDay: number) {
  const [year, month, day] = date.split("-").map(Number);
  if (startDay === 1 || day < startDay) return date.slice(0, 7);
  const next = new Date(Date.UTC(year, month, 1));
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}`;
}

export function isInPeriod(date: string, period: BudgetPeriod) {
  return date >= period.from && date <= period.to;
}

/** 두 날짜 사이 날 수 (b - a) */
export function diffDays(a: string, b: string) {
  return Math.round((parseUtcDate(b) - parseUtcDate(a)) / DAY_MS);
}

/** 기간의 날 수 (양 끝 포함) */
export function periodLength(period: BudgetPeriod) {
  return diffDays(period.from, period.to) + 1;
}

/** 2026-11-25 → "11.25" */
export function formatPeriodDate(date: string) {
  return `${date.slice(5, 7)}.${date.slice(8, 10)}`;
}

/** "11.25 – 12.24" */
export function formatPeriod(period: BudgetPeriod) {
  return `${formatPeriodDate(period.from)} – ${formatPeriodDate(period.to)}`;
}
