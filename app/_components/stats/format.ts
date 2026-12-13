import { formatMonthShort } from "../../_lib/date";
import { formatWon } from "../../_lib/format";

/** "7월 – 12월", 해가 바뀌면 "2025년 9월 – 2026년 2월" */
export function formatMonthRange(from: string, to: string) {
  if (from.slice(0, 4) !== to.slice(0, 4)) {
    return `${formatMonthShort(from, to)} – ${to.slice(0, 4)}년 ${formatMonthShort(to)}`;
  }
  return `${formatMonthShort(from)} – ${formatMonthShort(to)}`;
}

/** 비율 → "5.2%". 소수 한 자리, .0은 뗀다. */
export function formatRate(ratio: number) {
  return `${(ratio * 100).toFixed(1).replace(/\.0$/, "")}%`;
}

/** 부호를 붙인 원화 증감: "+12,300원", "-5,000원", "0원" */
export function formatDeltaWon(delta: number) {
  if (delta === 0) return formatWon(0);
  return `${delta > 0 ? "+" : "-"}${formatWon(Math.abs(delta))}`;
}

/**
 * 이전 달과 비교한 한 줄. NaN/Infinity가 나오지 않게 경우를 나눈다.
 *   previous 없음(창의 첫 달)  "이전 달 비교 없음"
 *   둘 다 0                    "지난달과 같음"
 *   지난달 0                    "지난달 0원"
 *   그 밖                       "지난달 대비 +12,300원 (+5.2%)"
 */
export function describeChange(current: number, previous: number | undefined) {
  if (previous === undefined) return "이전 달 비교 없음";
  const delta = current - previous;
  if (delta === 0) return "지난달과 같음";
  if (previous === 0) return `지난달 0원 → ${formatDeltaWon(delta)}`;
  const sign = delta > 0 ? "+" : "-";
  return `지난달 대비 ${formatDeltaWon(delta)} (${sign}${formatRate(Math.abs(delta) / previous)})`;
}
