"use client";

import { useSyncExternalStore } from "react";
import { isDemoMode } from "../auth/demoMode";
import type { RecurringFilters } from "./filters";

/*
 * '고정 지출 포함' / '고정 수입 포함' 설정. 둘 다 기본 켬이고 브라우저 localStorage에 따로 남긴다.
 * 체험 중에는 따로 메모리에만 둬서 실제 계정 화면의 설정을 읽지도 바꾸지도 않는다.
 * 접근이 막혀도(사파리 개인 정보 보호 모드 등) 메모리 값으로 동작한다.
 */
type FilterKey = keyof RecurringFilters;

const STORAGE_KEYS: Record<FilterKey, string> = {
  includeRecurringExpense: "account-book:include-recurring-expense",
  includeRecurringIncome: "account-book:include-recurring-income",
};

const listeners = new Set<() => void>();
const DEFAULT_FILTERS: RecurringFilters = {
  includeRecurringExpense: true,
  includeRecurringIncome: true,
};
const memory: RecurringFilters = { ...DEFAULT_FILTERS };
let demoMemory: RecurringFilters = { ...DEFAULT_FILTERS };

export function resetDemoRecurringFilters() {
  demoMemory = { ...DEFAULT_FILTERS };
}

function read(key: FilterKey): boolean {
  if (isDemoMode()) return demoMemory[key];
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS[key]);
    if (stored === "true" || stored === "false") return stored === "true";
  } catch {
    // 읽지 못하면 메모리 값을 쓴다.
  }
  return memory[key];
}

export function setRecurringFilter(key: FilterKey, value: boolean) {
  if (isDemoMode()) {
    demoMemory[key] = value;
  } else {
    memory[key] = value;
    try {
      window.localStorage.setItem(STORAGE_KEYS[key], String(value));
    } catch {
      // 저장하지 못해도 이번 세션에서는 메모리 값으로 동작한다.
    }
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || Object.values(STORAGE_KEYS).includes(event.key)) {
      listener();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

/** 서버 렌더와 하이드레이션 중에는 기본값(켬). 서버가 미리 받는 요약도 이 값이다. */
const getServerSnapshot = () => true;
const readExpense = () => read("includeRecurringExpense");
const readIncome = () => read("includeRecurringIncome");

export function useRecurringFilters(): RecurringFilters {
  const includeRecurringExpense = useSyncExternalStore(
    subscribe,
    readExpense,
    getServerSnapshot,
  );
  const includeRecurringIncome = useSyncExternalStore(
    subscribe,
    readIncome,
    getServerSnapshot,
  );
  return { includeRecurringExpense, includeRecurringIncome };
}
