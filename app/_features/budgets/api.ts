import { apiRequest, isApiEnabled } from "../../_lib/apiClient";
import { mockBudgetRecords } from "./mockData";
import { getMockCycleStartDay, setMockCycleStartDay } from "./mockSettings";
import { isValidCycleStartDay, resolveBudgetPeriod } from "./period";
import {
  type Budget,
  type BudgetSettings,
  MAX_BUDGET,
  MIN_BUDGET,
} from "./types";

/*
 * 월 예산 저장소.
 * NEXT_PUBLIC_API_BASE_URL이 있으면 NestJS API를, 없으면 메모리 목업을 쓴다.
 *
 *   fetchBudget   GET    /budgets?month=YYYY-MM
 *   saveBudget    PUT    /budgets/:month   { amount: number | null }
 *   removeBudget  DELETE /budgets/:month   (그 달 기록을 지워 이전 달 예산을 이어받는다)
 *   fetchBudgetSettings  GET /budgets/settings  → { cycleStartDay }
 *   saveBudgetSettings   PUT /budgets/settings  { cycleStartDay: 1 ~ 28 }
 */

// ── 목업 저장소 ──
// 서버와 같은 이월 규칙: 요청한 달 이하에서 가장 최근 기록을 쓴다.
let records = new Map<string, number | null>(Object.entries(mockBudgetRecords));

const MOCK_LATENCY_MS = 180;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolveMockBudget(month: string): Budget {
  const cycleStartDay = getMockCycleStartDay();
  const cycle = {
    cycleStartDay,
    period: resolveBudgetPeriod(month, cycleStartDay),
  };
  let source: string | null = null;
  for (const key of records.keys()) {
    if (key <= month && (source === null || key > source)) source = key;
  }
  const amount = source === null ? null : (records.get(source) ?? null);
  if (source === null || amount === null) {
    return {
      month,
      amount: null,
      isInherited: false,
      sourceMonth: null,
      ...cycle,
    };
  }
  return {
    month,
    amount,
    isInherited: source !== month,
    sourceMonth: source,
    ...cycle,
  };
}

function assertAmount(amount: number | null) {
  if (amount === null) return;
  if (!Number.isInteger(amount) || amount < MIN_BUDGET || amount > MAX_BUDGET) {
    throw new Error("예산은 1원부터 10억 원까지 정수로 입력해 주세요.");
  }
}

const mockRepository = {
  async fetchBudget(month: string) {
    return resolveMockBudget(month);
  },
  async saveBudget(month: string, amount: number | null) {
    await wait(MOCK_LATENCY_MS);
    assertAmount(amount);
    records = new Map(records).set(month, amount);
    return resolveMockBudget(month);
  },
  async removeBudget(month: string) {
    await wait(MOCK_LATENCY_MS);
    const next = new Map(records);
    next.delete(month);
    records = next;
  },
  async fetchBudgetSettings(): Promise<BudgetSettings> {
    return { cycleStartDay: getMockCycleStartDay() };
  },
  async saveBudgetSettings(cycleStartDay: number): Promise<BudgetSettings> {
    await wait(MOCK_LATENCY_MS);
    if (!isValidCycleStartDay(cycleStartDay)) {
      throw new Error("예산 시작일은 1 ~ 28 사이의 정수여야 합니다.");
    }
    setMockCycleStartDay(cycleStartDay);
    return { cycleStartDay };
  },
};

// ── NestJS API ──
const apiRepository = {
  async fetchBudget(month: string) {
    return apiRequest<Budget>(`/budgets?month=${encodeURIComponent(month)}`, {
      auth: true,
    });
  },
  async saveBudget(month: string, amount: number | null) {
    return apiRequest<Budget>(`/budgets/${encodeURIComponent(month)}`, {
      method: "PUT",
      body: { amount },
      auth: true,
    });
  },
  async removeBudget(month: string) {
    await apiRequest<void>(`/budgets/${encodeURIComponent(month)}`, {
      method: "DELETE",
      auth: true,
    });
  },
  async fetchBudgetSettings() {
    return apiRequest<BudgetSettings>("/budgets/settings", { auth: true });
  },
  async saveBudgetSettings(cycleStartDay: number) {
    return apiRequest<BudgetSettings>("/budgets/settings", {
      method: "PUT",
      body: { cycleStartDay },
      auth: true,
    });
  },
};

const repository = isApiEnabled ? apiRepository : mockRepository;

export function fetchBudget(month: string): Promise<Budget> {
  return repository.fetchBudget(month);
}

/** amount가 null이면 그 달부터 예산을 해제한다. */
export function saveBudget(
  month: string,
  amount: number | null,
): Promise<Budget> {
  return repository.saveBudget(month, amount);
}

export function removeBudget(month: string): Promise<void> {
  return repository.removeBudget(month);
}

export function fetchBudgetSettings(): Promise<BudgetSettings> {
  return repository.fetchBudgetSettings();
}

export function saveBudgetSettings(
  cycleStartDay: number,
): Promise<BudgetSettings> {
  return repository.saveBudgetSettings(cycleStartDay);
}
