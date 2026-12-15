import dayjs from "dayjs";
import { formatNumber } from "../../_lib/format";

/*
 * 할부 회차 계산(서버 installment-schedule.ts와 같은 규칙). 등록 폼 미리보기와 목업이 함께 쓴다.
 */

/**
 * 총액을 개월 수로 나눈다. 모든 회차는 floor(total / months)이고 나머지는 1회차에 더한다.
 * 예) 1,000,000원 3개월 → [333,334, 333,333, 333,333]
 */
export function splitInstallmentAmounts(
  totalAmount: number,
  totalMonths: number,
): number[] {
  const base = Math.floor(totalAmount / totalMonths);
  const remainder = totalAmount - base * totalMonths;
  return Array.from({ length: totalMonths }, (_, i) =>
    i === 0 ? base + remainder : base,
  );
}

/**
 * 회차별 날짜. 1회차는 startDate, 이후 매달 같은 날이고 그 달에 없는 날이면 말일로 당긴다.
 * 예) 2026-01-31 3개월 → 2026-01-31, 2026-02-28, 2026-03-31
 */
export function installmentDates(
  startDate: string,
  totalMonths: number,
): string[] {
  const first = dayjs(`${startDate.slice(0, 7)}-01`);
  const day = Number(startDate.slice(8, 10));
  return Array.from({ length: totalMonths }, (_, i) => {
    const month = first.add(i, "month");
    return month.date(Math.min(day, month.daysInMonth())).format("YYYY-MM-DD");
  });
}

/** 2026-12-15 → 2026.12.15 */
export function formatDotDate(date: string) {
  return date.replaceAll("-", ".");
}

/**
 * 등록 폼의 회차 미리보기 문구.
 * 나누어떨어지면 "매월 200,000원 × 6회",
 * 아니면 "1회차 333,334원 · 2~3회차 월 333,333원".
 */
export function describeSplit(amounts: number[]) {
  const [first, ...rest] = amounts;
  const base = rest[0] ?? first;
  if (first === base)
    return `매월 ${formatNumber(base)}원 × ${amounts.length}회`;
  const restRange = amounts.length === 2 ? "2회차" : `2~${amounts.length}회차`;
  return `1회차 ${formatNumber(first)}원 · ${restRange} 월 ${formatNumber(base)}원`;
}

/** 시작일의 날짜가 어떤 달에는 없어서 말일로 당겨지는지 */
export function hasClampedMonth(startDate: string, dates: string[]) {
  const day = startDate.slice(8, 10);
  return dates.some((date) => date.slice(8, 10) !== day);
}
