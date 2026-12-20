import { apiRequest } from "../../_lib/apiClient";
import { shouldUseMock } from "../auth/demoMode";
import { assertMockCategory, resolveCategory } from "../categories/mockStore";
import { getToday, toMonthKey } from "../../_lib/date";
import {
  toCategoryRef,
  toTransaction,
  type ServerTransaction,
} from "../transactions/adapters";
import {
  getMockTransactions,
  nextMockId,
  setMockTransactions,
  wait,
} from "../transactions/mockStore";
import type { Transaction } from "../transactions/types";
import {
  addMockSkip,
  getMockRules,
  removeMockSkip,
  removeMockSkipsOf,
  setMockRules,
} from "./mockStore";
import { isMonthInRule, occurrenceDate, sumMonthlyTotals } from "./projection";
import {
  DAY_OF_MONTH_MAX,
  DAY_OF_MONTH_MIN,
  type OccurrenceInput,
  type RecurringRule,
  type RecurringRuleInput,
  type RecurringRuleList,
  type RecurringRulePatch,
} from "./types";

/*
 * 반복 규칙(정기 내역) 저장소.
 * NEXT_PUBLIC_API_BASE_URL이 있으면 NestJS API를, 없거나 체험 중이면 메모리 목업을 쓴다.
 *
 *   fetchRecurringRules  GET    /recurring  → { rules, monthlyIncomeTotal, monthlyExpenseTotal }
 *   createRecurringRule  POST   /recurring
 *   updateRecurringRule  PATCH  /recurring/:id   (isActive 포함, 보낸 필드만)
 *   removeRecurringRule  DELETE /recurring/:id
 *   saveOccurrence       PUT    /recurring/:id/occurrences/:month  (그 달만 실제 내역으로 저장)
 *   skipOccurrence       DELETE /recurring/:id/occurrences/:month  (그 달 건너뛰기)
 *
 * 규칙을 바꾸면 아직 저장하지도 건너뛰지도 않은 모든 달(지난 달 포함)의 예정 항목이 바뀐다.
 */

// ── 목업 저장소 (서버와 같은 규칙) ──
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function findMockRule(id: string) {
  const rule = getMockRules().find((item) => item.id === id);
  if (!rule) throw new Error("반복 규칙을 찾을 수 없습니다.");
  return rule;
}

function assertRule(rule: RecurringRuleInput) {
  if (
    !Number.isInteger(rule.dayOfMonth) ||
    rule.dayOfMonth < DAY_OF_MONTH_MIN ||
    rule.dayOfMonth > DAY_OF_MONTH_MAX
  ) {
    throw new Error("반복일은 1 ~ 31 사이의 정수여야 합니다.");
  }
  if (!MONTH_PATTERN.test(rule.startMonth)) {
    throw new Error("시작 월은 YYYY-MM 형식이어야 합니다.");
  }
  if (rule.endMonth !== null && !MONTH_PATTERN.test(rule.endMonth)) {
    throw new Error("종료 월은 YYYY-MM 형식이어야 합니다.");
  }
  if (rule.endMonth !== null && rule.endMonth < rule.startMonth) {
    throw new Error("종료 월은 시작 월보다 빠를 수 없습니다.");
  }
}

/** 반복일 오름차순, 같은 날은 만든 순서(배열 순서) */
function sortedRules() {
  return [...getMockRules()].sort((a, b) => a.dayOfMonth - b.dayOfMonth);
}

function assertMonthInRule(rule: RecurringRule, month: string) {
  if (!MONTH_PATTERN.test(month)) {
    throw new Error("월은 YYYY-MM 형식이어야 합니다.");
  }
  if (!isMonthInRule(rule, month)) {
    throw new Error("반복 규칙의 시작 월 ~ 종료 월 밖의 달입니다.");
  }
}

function findSavedOccurrence(ruleId: string, month: string) {
  return getMockTransactions().find(
    (transaction) =>
      transaction.recurringRuleId === ruleId &&
      transaction.recurringMonth === month,
  );
}

const mockRepository = {
  async fetchRecurringRules(): Promise<RecurringRuleList> {
    const rules = sortedRules().map(resolveCategory);
    return { rules, ...sumMonthlyTotals(rules) };
  },
  async createRecurringRule(input: RecurringRuleInput) {
    await wait();
    assertRule(input);
    assertMockCategory(input.categoryId, input.type);
    const created: RecurringRule = resolveCategory({
      ...input,
      memo: input.memo.trim(),
      id: nextMockId(),
      isActive: true,
    });
    setMockRules([...getMockRules(), created]);
    return created;
  },
  async updateRecurringRule(id: string, patch: RecurringRulePatch) {
    await wait();
    const current = findMockRule(id);
    const updated: RecurringRule = resolveCategory({ ...current, ...patch });
    assertRule(updated);
    assertMockCategory(updated.categoryId, updated.type);
    setMockRules(
      getMockRules().map((rule) => (rule.id === id ? updated : rule)),
    );
    return updated;
  },
  async removeRecurringRule(id: string) {
    await wait();
    findMockRule(id);
    setMockRules(getMockRules().filter((rule) => rule.id !== id));
    removeMockSkipsOf(id);
    // 저장해 둔 발생분은 일반 내역으로 남는다.
    setMockTransactions(
      getMockTransactions().map((transaction) =>
        transaction.recurringRuleId === id
          ? { ...transaction, recurringRuleId: null, recurringMonth: null }
          : transaction,
      ),
    );
  },
  async saveOccurrence(
    ruleId: string,
    month: string,
    input: OccurrenceInput,
  ): Promise<Transaction> {
    await wait();
    const rule = findMockRule(ruleId);
    assertMonthInRule(rule, month);
    const saved = findSavedOccurrence(ruleId, month);
    const date =
      input.date ?? saved?.date ?? occurrenceDate(month, rule.dayOfMonth);
    if (toMonthKey(date) !== month) {
      throw new Error("날짜는 수정하려는 달 안의 날짜여야 합니다.");
    }
    const categoryId = input.categoryId ?? saved?.categoryId ?? rule.categoryId;
    assertMockCategory(categoryId, rule.type);
    const next: Transaction = resolveCategory({
      id: saved?.id ?? nextMockId(),
      type: rule.type,
      categoryId,
      amount: input.amount ?? saved?.amount ?? rule.amount,
      memo: (input.memo ?? saved?.memo ?? rule.memo).trim(),
      date,
      recurringRuleId: ruleId,
      recurringMonth: month,
      isUpcoming: false,
    });
    removeMockSkip(ruleId, month);
    setMockTransactions(
      saved
        ? getMockTransactions().map((transaction) =>
            transaction.id === saved.id ? next : transaction,
          )
        : [...getMockTransactions(), next],
    );
    return next;
  },
  async skipOccurrence(ruleId: string, month: string) {
    await wait();
    const rule = findMockRule(ruleId);
    assertMonthInRule(rule, month);
    addMockSkip(ruleId, month);
    setMockTransactions(
      getMockTransactions().filter(
        (transaction) =>
          !(
            transaction.recurringRuleId === ruleId &&
            transaction.recurringMonth === month
          ),
      ),
    );
  },
};

// ── NestJS API ──
function rulePath(id: string) {
  return `/recurring/${encodeURIComponent(id)}`;
}

function occurrencePath(ruleId: string, month: string) {
  return `${rulePath(ruleId)}/occurrences/${encodeURIComponent(month)}`;
}

/** 응답의 category가 빠져도 화면이 깨지지 않게 채운다. */
function toRule(raw: RecurringRule): RecurringRule {
  return { ...raw, category: toCategoryRef(raw.categoryId, raw.category) };
}

const apiRepository = {
  async fetchRecurringRules() {
    const list = await apiRequest<RecurringRuleList>("/recurring", {
      auth: true,
    });
    return { ...list, rules: list.rules.map(toRule) };
  },
  async createRecurringRule(input: RecurringRuleInput) {
    const created = await apiRequest<RecurringRule>("/recurring", {
      method: "POST",
      body: input,
      auth: true,
    });
    return toRule(created);
  },
  async updateRecurringRule(id: string, patch: RecurringRulePatch) {
    const updated = await apiRequest<RecurringRule>(rulePath(id), {
      method: "PATCH",
      body: patch,
      auth: true,
    });
    return toRule(updated);
  },
  async removeRecurringRule(id: string) {
    await apiRequest<void>(rulePath(id), { method: "DELETE", auth: true });
  },
  async saveOccurrence(ruleId: string, month: string, input: OccurrenceInput) {
    const saved = await apiRequest<ServerTransaction>(
      occurrencePath(ruleId, month),
      { method: "PUT", body: input, auth: true },
    );
    return toTransaction(saved);
  },
  async skipOccurrence(ruleId: string, month: string) {
    await apiRequest<void>(occurrencePath(ruleId, month), {
      method: "DELETE",
      auth: true,
    });
  },
};

/** 체험 모드는 실행 중에 바뀌므로 부를 때마다 고른다. */
function getRepository() {
  return shouldUseMock() ? mockRepository : apiRepository;
}

export function fetchRecurringRules(): Promise<RecurringRuleList> {
  return getRepository().fetchRecurringRules();
}

export function createRecurringRule(
  input: RecurringRuleInput,
): Promise<RecurringRule> {
  return getRepository().createRecurringRule(input);
}

export function updateRecurringRule(
  id: string,
  patch: RecurringRulePatch,
): Promise<RecurringRule> {
  return getRepository().updateRecurringRule(id, patch);
}

export function removeRecurringRule(id: string): Promise<void> {
  return getRepository().removeRecurringRule(id);
}

export function saveOccurrence(
  ruleId: string,
  month: string,
  input: OccurrenceInput,
): Promise<Transaction> {
  return getRepository().saveOccurrence(ruleId, month, input);
}

export function skipOccurrence(ruleId: string, month: string): Promise<void> {
  return getRepository().skipOccurrence(ruleId, month);
}

/** 새 규칙의 기본 시작 월 (서울 기준 이번 달) */
export function currentMonth() {
  return toMonthKey(getToday());
}
