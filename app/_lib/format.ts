const numberFormatter = new Intl.NumberFormat("ko-KR");

export function formatNumber(value: number) {
  return numberFormatter.format(value);
}

export function formatWon(value: number) {
  return `${formatNumber(value)}원`;
}

/** 부호를 붙인 원화. 0은 부호 없이. */
export function formatSignedWon(value: number) {
  if (value === 0) return formatWon(0);
  return `${value > 0 ? "+" : "-"}${formatWon(Math.abs(value))}`;
}

export function formatPercent(ratio: number) {
  return `${(ratio * 100).toFixed(1)}%`;
}

function trimDecimal(value: number) {
  return value.toFixed(1).replace(/\.0$/, "");
}

/**
 * 좁은 캘린더 셀용 축약 금액. 1만 원 미만은 그대로, 이상은 만/억 단위.
 * 예: 8,500 → "8,500", 195,000 → "19.5만", 3,450,000 → "345만", 123,000,000 → "1.2억"
 */
export function formatCompactNumber(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs < 10_000) return `${sign}${formatNumber(abs)}`;

  if (abs < 100_000_000) {
    const man = Math.round(abs / 1_000) / 10;
    // 100만 이상은 소수점 없이. 반올림으로 1억에 닿으면 억 단위로 넘긴다.
    if (man < 100) return `${sign}${trimDecimal(man)}만`;
    const rounded = Math.round(man);
    if (rounded >= 10_000) return `${sign}1억`;
    return `${sign}${formatNumber(rounded)}만`;
  }

  const eok = Math.round(abs / 10_000_000) / 10;
  return `${sign}${eok >= 100 ? formatNumber(Math.round(eok)) : trimDecimal(eok)}억`;
}
