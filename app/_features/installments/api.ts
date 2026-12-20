import { apiRequest } from "../../_lib/apiClient";
import { shouldUseMock } from "../auth/demoMode";
import { addMonths, getToday, toMonthKey } from "../../_lib/date";
import { formatNumber } from "../../_lib/format";
import {
  assertMockCategory,
  getMockCategoryRef,
} from "../categories/mockStore";
import { toCategoryRef } from "../transactions/adapters";
import {
  getMockTransactions,
  setMockTransactions,
  wait,
} from "../transactions/mockStore";
import type { ExpenseTransaction } from "../transactions/types";
import { buildInstallmentRows, type MockInstallmentPlan } from "./mockData";
import { getMockPlans, setMockPlans } from "./mockStore";
import {
  INSTALLMENT_MONTHS_MAX,
  INSTALLMENT_MONTHS_MIN,
  INSTALLMENT_TIMELINE_MONTHS,
  type InstallmentInput,
  type InstallmentList,
  type InstallmentPayment,
  type InstallmentPlan,
  type PrepayInput,
} from "./types";

/*
 * 무이자 할부 저장소. NEXT_PUBLIC_API_BASE_URL이 있으면 NestJS API를, 없거나 체험 중이면 메모리 목업을 쓴다.
 *
 *   fetchInstallments   GET    /installments?today=YYYY-MM-DD → InstallmentList
 *   createInstallment   POST   /installments                  → InstallmentPlan
 *   prepayInstallment   POST   /installments/:id/prepay       → { plan, transaction }
 *   removeInstallment   DELETE /installments/:id              (모든 회차 내역 함께 삭제)
 *
 * 목업은 서버와 같은 규칙을 따른다: 나머지는 1회차, 말일 보정, 낸 회차 = 날짜 ≤ today 또는 선결제,
 * 선결제는 남은 회차 앞에서부터 count개(2개 이상이면 첫 회차 내역에 합치고 나머지는 지움).
 */

const AMOUNT_MAX = 1_000_000_000;
const MEMO_MAX = 200;

// ── 목업 저장소 ──
function planRows(planId: string) {
  return getMockTransactions()
    .filter(
      (row): row is ExpenseTransaction => row.installmentPlanId === planId,
    )
    .sort(
      (a, b) =>
        (a.installmentIndex ?? 0) - (b.installmentIndex ?? 0) ||
        a.date.localeCompare(b.date),
    );
}

function coveredCount(row: ExpenseTransaction) {
  const start = row.installmentIndex ?? 0;
  return (row.installmentEndIndex ?? start) - start + 1;
}

function isPaid(row: ExpenseTransaction, today: string) {
  return Boolean(row.isPrepaid) || row.date <= today;
}

function toPlan(plan: MockInstallmentPlan, today: string): InstallmentPlan {
  let paidCount = 0;
  let paidAmount = 0;
  let remainingCount = 0;
  let remainingAmount = 0;
  let endDate: string | null = null;
  const unpaidInstallments: InstallmentPayment[] = [];
  for (const row of planRows(plan.id)) {
    if (endDate === null || row.date > endDate) endDate = row.date;
    if (isPaid(row, today)) {
      paidCount += coveredCount(row);
      paidAmount += row.amount;
    } else {
      remainingCount += coveredCount(row);
      remainingAmount += row.amount;
      unpaidInstallments.push({
        id: row.id,
        index: row.installmentIndex ?? 0,
        date: row.date,
        amount: row.amount,
      });
    }
  }
  return {
    id: plan.id,
    categoryId: plan.categoryId,
    category: getMockCategoryRef(plan.categoryId),
    memo: plan.memo,
    totalAmount: plan.totalAmount,
    totalMonths: plan.totalMonths,
    startDate: plan.startDate,
    endDate,
    status: plan.settledAt
      ? "settled"
      : remainingCount === 0
        ? "matured"
        : "active",
    settledAt: plan.settledAt,
    paidCount,
    paidAmount,
    remainingCount,
    remainingAmount,
    nextPayment: unpaidInstallments[0] ?? null,
    unpaidInstallments,
  };
}

function findMockPlan(id: string) {
  const plan = getMockPlans().find((item) => item.id === id);
  if (!plan) throw new Error("할부 내역을 찾을 수 없습니다.");
  return plan;
}

let mockSequence = 0;

const mockRepository = {
  async fetchInstallments(today: string): Promise<InstallmentList> {
    await wait();
    const thisMonth = toMonthKey(today);
    const months = Array.from({ length: INSTALLMENT_TIMELINE_MONTHS }, (_, i) =>
      addMonths(thisMonth, i),
    );
    const totals = new Map(months.map((month) => [month, 0]));
    let thisMonthTotal = 0;
    const active: { createdAt: number; plan: InstallmentPlan }[] = [];
    const completed: { createdAt: number; plan: InstallmentPlan }[] = [];

    for (const plan of getMockPlans()) {
      for (const row of planRows(plan.id)) {
        const month = toMonthKey(row.date);
        if (month === thisMonth) thisMonthTotal += row.amount;
        const total = totals.get(month);
        if (total !== undefined) totals.set(month, total + row.amount);
      }
      const response = toPlan(plan, today);
      (response.status === "active" ? active : completed).push({
        createdAt: plan.createdAt,
        plan: response,
      });
    }
    active.sort(
      (a, b) =>
        (a.plan.nextPayment?.date ?? "").localeCompare(
          b.plan.nextPayment?.date ?? "",
        ) || b.createdAt - a.createdAt,
    );
    completed.sort(
      (a, b) =>
        (b.plan.endDate ?? "").localeCompare(a.plan.endDate ?? "") ||
        b.createdAt - a.createdAt,
    );

    return {
      today,
      summary: {
        activeCount: active.length,
        completedCount: completed.length,
        thisMonthTotal,
        totalRemainingAmount: active.reduce(
          (sum, item) => sum + item.plan.remainingAmount,
          0,
        ),
      },
      timeline: months.map((month) => ({
        month,
        amount: totals.get(month) ?? 0,
      })),
      active: active.map((item) => item.plan),
      completed: completed.map((item) => item.plan),
    };
  },

  async createInstallment(input: InstallmentInput): Promise<InstallmentPlan> {
    await wait();
    const { totalAmount, totalMonths } = input;
    if (
      !Number.isInteger(totalMonths) ||
      totalMonths < INSTALLMENT_MONTHS_MIN ||
      totalMonths > INSTALLMENT_MONTHS_MAX
    ) {
      throw new Error(
        `할부 개월 수는 ${INSTALLMENT_MONTHS_MIN} ~ ${INSTALLMENT_MONTHS_MAX} 사이의 정수여야 합니다.`,
      );
    }
    if (!Number.isInteger(totalAmount) || totalAmount < 1)
      throw new Error("총액은 1원 이상이어야 합니다.");
    if (totalAmount > AMOUNT_MAX)
      throw new Error(`총액은 ${formatNumber(AMOUNT_MAX)}원 이하여야 합니다.`);
    if (totalAmount < totalMonths)
      throw new Error(
        "총액은 할부 개월 수 이상이어야 합니다(회차마다 1원 이상).",
      );
    if (input.memo.length > MEMO_MAX)
      throw new Error(`메모는 ${MEMO_MAX}자 이하로 입력해 주세요.`);
    assertMockCategory(input.categoryId, "expense");

    mockSequence += 1;
    const plan: MockInstallmentPlan = {
      id: `local-inst-${Date.now().toString(36)}-${mockSequence}`,
      categoryId: input.categoryId,
      memo: input.memo,
      totalAmount,
      totalMonths,
      startDate: input.startDate,
      settledAt: null,
      createdAt: Date.now(),
    };
    setMockPlans([...getMockPlans(), plan]);
    setMockTransactions([
      ...getMockTransactions(),
      ...buildInstallmentRows(plan, (index) => `${plan.id}-${index}`),
    ]);
    return toPlan(plan, getToday());
  },

  async prepayInstallment(id: string, input: PrepayInput, today: string) {
    await wait();
    const plan = findMockPlan(id);
    const unpaid = planRows(id).filter((row) => !isPaid(row, today));
    if (unpaid.length === 0) throw new Error("선결제할 남은 회차가 없습니다.");
    if (!Number.isInteger(input.count) || input.count < 1)
      throw new Error("선결제할 회차 수는 1 이상의 정수여야 합니다.");
    if (input.count > unpaid.length)
      throw new Error("남은 회차 수보다 많이 선결제할 수 없습니다.");

    const targets = unpaid.slice(0, input.count);
    const [first, ...rest] = targets;
    const last = targets[targets.length - 1];
    const amount = targets.reduce((sum, row) => sum + row.amount, 0);
    if (amount > AMOUNT_MAX)
      throw new Error(
        `선결제 금액 합계는 ${formatNumber(AMOUNT_MAX)}원 이하여야 합니다.`,
      );
    const prepaid: ExpenseTransaction = {
      ...first,
      date: input.date,
      isPrepaid: true,
      ...(rest.length > 0
        ? {
            amount,
            installmentEndIndex:
              last.installmentEndIndex ?? last.installmentIndex,
          }
        : {}),
    };
    const removed = new Set(rest.map((row) => row.id));
    setMockTransactions(
      getMockTransactions()
        .filter((row) => !removed.has(row.id))
        .map((row) => (row.id === first.id ? prepaid : row)),
    );
    if (unpaid.length === targets.length) {
      setMockPlans(
        getMockPlans().map((item) =>
          item.id === id
            ? { ...item, settledAt: new Date().toISOString() }
            : item,
        ),
      );
    }
    return toPlan(findMockPlan(plan.id), today);
  },

  async removeInstallment(id: string) {
    await wait();
    findMockPlan(id);
    setMockPlans(getMockPlans().filter((plan) => plan.id !== id));
    setMockTransactions(
      getMockTransactions().filter((row) => row.installmentPlanId !== id),
    );
  },
};

// ── NestJS API ──
/** 응답의 category가 빠져도 화면이 깨지지 않게 채운다. */
function toApiPlan(raw: InstallmentPlan): InstallmentPlan {
  return { ...raw, category: toCategoryRef(raw.categoryId, raw.category) };
}

const apiRepository = {
  async fetchInstallments(today: string) {
    const params = new URLSearchParams({ today });
    const list = await apiRequest<InstallmentList>(
      `/installments?${params.toString()}`,
      { auth: true },
    );
    return {
      ...list,
      active: list.active.map(toApiPlan),
      completed: list.completed.map(toApiPlan),
    };
  },
  async createInstallment(input: InstallmentInput) {
    const created = await apiRequest<InstallmentPlan>("/installments", {
      method: "POST",
      body: input,
      auth: true,
    });
    return toApiPlan(created);
  },
  async prepayInstallment(id: string, input: PrepayInput, today: string) {
    const result = await apiRequest<{ plan: InstallmentPlan }>(
      `/installments/${encodeURIComponent(id)}/prepay`,
      { method: "POST", body: { ...input, today }, auth: true },
    );
    return toApiPlan(result.plan);
  },
  removeInstallment(id: string) {
    return apiRequest<void>(`/installments/${encodeURIComponent(id)}`, {
      method: "DELETE",
      auth: true,
    });
  },
};

/** 체험 모드는 실행 중에 바뀌므로 부를 때마다 고른다. */
function getRepository() {
  return shouldUseMock() ? mockRepository : apiRepository;
}

/** today(서울 기준 YYYY-MM-DD) 기준으로 낸 회차·남은 회차를 가른 목록 */
export function fetchInstallments(today: string): Promise<InstallmentList> {
  return getRepository().fetchInstallments(today);
}

export function createInstallment(
  input: InstallmentInput,
): Promise<InstallmentPlan> {
  return getRepository().createInstallment(input);
}

/** 남은 회차 앞에서부터 count개를 date에 한 번에 낸다. 선결제 뒤 계획 요약을 돌려준다. */
export function prepayInstallment(
  id: string,
  input: PrepayInput,
  today: string,
): Promise<InstallmentPlan> {
  return getRepository().prepayInstallment(id, input, today);
}

export function removeInstallment(id: string): Promise<void> {
  return getRepository().removeInstallment(id);
}
