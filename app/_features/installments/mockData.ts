import { MOCK_CATEGORY_ID, seedCategoryRef } from "../categories/mockData";
import type { ExpenseTransaction } from "../transactions/types";
import { installmentDates, splitInstallmentAmounts } from "./schedule";

/*
 * 목업 할부 계획(진행 중 2, 만기 완료 1, 선결제 완료 1)과 그 회차 내역.
 * 회차 내역은 거래 목업 저장소(transactions/mockStore)의 초기값에 함께 들어간다.
 */

export type MockInstallmentPlan = {
  id: string;
  categoryId: string;
  memo: string;
  totalAmount: number;
  totalMonths: number;
  startDate: string;
  settledAt: string | null;
  /** 정렬용 생성 순서 */
  createdAt: number;
};

/** 계획의 회차 내역을 서버와 같은 규칙(나머지는 1회차, 말일 보정)으로 만든다. */
export function buildInstallmentRows(
  plan: MockInstallmentPlan,
  makeId: (index: number) => string,
): ExpenseTransaction[] {
  const amounts = splitInstallmentAmounts(plan.totalAmount, plan.totalMonths);
  const dates = installmentDates(plan.startDate, plan.totalMonths);
  return amounts.map((amount, i) => ({
    id: makeId(i + 1),
    type: "expense",
    categoryId: plan.categoryId,
    category: seedCategoryRef(plan.categoryId),
    date: dates[i],
    amount,
    memo: plan.memo,
    installmentPlanId: plan.id,
    installmentIndex: i + 1,
    installmentEndIndex: null,
    installmentTotalMonths: plan.totalMonths,
    isPrepaid: false,
  }));
}

const plans: MockInstallmentPlan[] = [
  {
    id: "inst-laptop",
    categoryId: MOCK_CATEGORY_ID.SHOPPING,
    memo: "노트북",
    totalAmount: 1_200_000,
    totalMonths: 12,
    startDate: "2026-09-10",
    settledAt: null,
    createdAt: 3,
  },
  {
    id: "inst-earphone",
    categoryId: MOCK_CATEGORY_ID.SHOPPING,
    memo: "무선 이어폰",
    totalAmount: 359_000,
    totalMonths: 3,
    startDate: "2026-11-30",
    settledAt: null,
    createdAt: 4,
  },
  {
    id: "inst-dental",
    categoryId: MOCK_CATEGORY_ID.MEDICAL,
    memo: "치과 치료",
    totalAmount: 600_000,
    totalMonths: 3,
    startDate: "2026-07-20",
    settledAt: null,
    createdAt: 1,
  },
  {
    id: "inst-shoes",
    categoryId: MOCK_CATEGORY_ID.SHOPPING,
    memo: "운동화",
    totalAmount: 240_000,
    totalMonths: 4,
    startDate: "2026-10-05",
    settledAt: "2026-11-20T03:00:00.000Z",
    createdAt: 2,
  },
];

function seedRows() {
  const rows = plans.flatMap((plan) =>
    buildInstallmentRows(plan, (index) => `${plan.id}-${index}`),
  );
  // 운동화: 3~4회차를 2026-11-20에 한 번에 선결제해 3회차 내역에 합쳤다.
  const third = rows.find((row) => row.id === "inst-shoes-3");
  if (third) {
    third.date = "2026-11-20";
    third.amount = 120_000;
    third.installmentEndIndex = 4;
    third.isPrepaid = true;
  }
  return rows.filter((row) => row.id !== "inst-shoes-4");
}

export const mockInstallmentPlans: readonly MockInstallmentPlan[] = plans;
export const mockInstallmentTransactions: ExpenseTransaction[] = seedRows();
