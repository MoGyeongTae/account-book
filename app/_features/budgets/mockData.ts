/**
 * 목업 예산 기록. 달(YYYY-MM) → 금액(null이면 그 달부터 해제).
 * 2026-12에 200만 원을 정해 두어, 그 이후 달은 이월되고 2026-11 이전은 예산 없음이 된다.
 */
export const mockBudgetRecords: Record<string, number | null> = {
  "2026-12": 2_000_000,
};
