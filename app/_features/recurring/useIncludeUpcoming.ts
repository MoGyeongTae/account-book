"use client";

import { useSyncExternalStore } from "react";

/*
 * '예정 포함' 설정. 켜면(기본) 오늘 이후의 정기 내역 예정 항목까지 지출·수입·잔액·예산·카테고리에 더하고,
 * 끄면 오늘까지 실제로 생긴 것만 더한다. 캘린더와 선택일 내역은 어느 쪽이든 예정 항목을 보여 준다.
 * 브라우저 localStorage에 남긴다. 접근이 막혀도(사파리 개인 정보 보호 모드 등) 메모리 값으로 동작한다.
 */
const STORAGE_KEY = "account-book:include-upcoming";

const listeners = new Set<() => void>();
let memoryValue = true;

function read(): boolean {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "true" || stored === "false") return stored === "true";
  } catch {
    // 읽지 못하면 메모리 값을 쓴다.
  }
  return memoryValue;
}

export function setIncludeUpcoming(value: boolean) {
  memoryValue = value;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // 저장하지 못해도 이번 세션에서는 메모리 값으로 동작한다.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

/** 서버 렌더와 하이드레이션 중에는 기본값(켬). 서버가 미리 받는 요약도 이 값이다. */
const getServerSnapshot = () => true;

export function useIncludeUpcoming() {
  return useSyncExternalStore(subscribe, read, getServerSnapshot);
}
