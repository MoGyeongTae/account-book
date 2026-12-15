import type { CategoryRef } from "../categories/types";

/*
 * 무이자 할부. 서버(account-book-server /api/installments)의 응답 모양을 그대로 쓴다.
 * 할부를 만들면 회차마다 실제 지출 내역이 생기고, 그 내역은 반복 항목이 아니라서
 * '고정 지출 포함'을 꺼도 늘 합계·통계·예산에 들어간다.
 */

/** 서버 DTO와 같은 범위(2 ~ 36개월, 총액 1 ~ 10억이고 개월 수 이상) */
export const INSTALLMENT_MONTHS_MIN = 2;
export const INSTALLMENT_MONTHS_MAX = 36;
/** GET /installments timeline 개월 수 */
export const INSTALLMENT_TIMELINE_MONTHS = 6;

export type InstallmentStatus = "active" | "matured" | "settled";

/** 남은 회차 하나 */
export type InstallmentPayment = {
  /** 회차 내역 id (/transactions의 id) */
  id: string;
  index: number;
  /** YYYY-MM-DD */
  date: string;
  amount: number;
};

export type InstallmentPlan = {
  id: string;
  /** 내 지출 카테고리 id */
  categoryId: string;
  category: CategoryRef;
  memo: string;
  totalAmount: number;
  totalMonths: number;
  /** 1회차 날짜 YYYY-MM-DD */
  startDate: string;
  /** 연결된 회차 내역 중 가장 늦은 날짜 */
  endDate: string | null;
  /** active: 남은 회차 있음, matured: 만기 완료, settled: 선결제로 완납 */
  status: InstallmentStatus;
  settledAt: string | null;
  paidCount: number;
  paidAmount: number;
  remainingCount: number;
  remainingAmount: number;
  nextPayment: InstallmentPayment | null;
  /** 남은 회차 전부(회차 오름차순). 선결제 범위 미리보기에 쓴다. */
  unpaidInstallments: InstallmentPayment[];
};

export type InstallmentList = {
  today: string;
  summary: {
    activeCount: number;
    completedCount: number;
    /** today가 속한 달의 할부 회차 내역 합계 */
    thisMonthTotal: number;
    /** active 계획의 remainingAmount 합계 */
    totalRemainingAmount: number;
  };
  /** today가 속한 달부터 6개월, 달마다 할부 회차 내역 합계 */
  timeline: { month: string; amount: number }[];
  /** 다음 결제일 오름차순 */
  active: InstallmentPlan[];
  /** matured + settled, endDate 내림차순 */
  completed: InstallmentPlan[];
};

/** POST /installments 본문 */
export type InstallmentInput = {
  /** 내 지출 카테고리 id(수입 카테고리면 400) */
  categoryId: string;
  totalAmount: number;
  totalMonths: number;
  /** 1회차 날짜 YYYY-MM-DD */
  startDate: string;
  memo: string;
};

/** POST /installments/:id/prepay 본문 */
export type PrepayInput = {
  /** 남은 회차 중 앞에서부터 낼 회차 수 */
  count: number;
  /** 선결제한 날짜 YYYY-MM-DD */
  date: string;
};
