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
  return `${value > 0 ? "+" : "−"}${formatWon(Math.abs(value))}`;
}

export function formatPercent(ratio: number) {
  return `${(ratio * 100).toFixed(1)}%`;
}
