/** 할부 목록 쿼리 키. 거래·정기 내역 쪽에서도 무효화하므로 의존성 없는 파일에 둔다. */
export const installmentKeys = {
  all: ["installments"] as const,
  list: (today: string) => [...installmentKeys.all, "list", today] as const,
};
