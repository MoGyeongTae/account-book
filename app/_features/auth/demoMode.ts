import { useSyncExternalStore } from "react";
import { isApiEnabled } from "../../_lib/apiBase";

/*
 * 체험 모드: 실연동 빌드에서 로그인 없이 목업 데이터로 둘러보는 상태.
 * - sessionStorage에 두어 새로고침에는 남고 탭을 닫으면 끝난다. 다른 탭에는 영향이 없다.
 * - 처음 한 번만 저장소를 읽고 그 뒤로는 메모리 값이 기준이다. sessionStorage가 막혀도 이 탭에서는 동작한다.
 * - 켜고 끌 때는 캐시·목업도 함께 비워야 하므로 화면에서는 sessionSwitch.ts의 함수를 쓴다.
 */
const STORAGE_KEY = "account-book:demo-mode";

const listeners = new Set<() => void>();
let active: boolean | null = null;

function readStored(): boolean | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return null;
  }
}

export function isDemoMode(): boolean {
  if (!isApiEnabled || typeof window === "undefined") return false;
  active ??= readStored() ?? false;
  return active;
}

function setDemoMode(next: boolean) {
  active = next;
  try {
    if (next) window.sessionStorage.setItem(STORAGE_KEY, "1");
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // 저장하지 못해도 이 탭에서는 메모리 값으로 동작한다.
  }
  for (const listener of listeners) listener();
}

export function enterDemoMode() {
  setDemoMode(true);
}

export function exitDemoMode() {
  setDemoMode(false);
}

/** 목업 저장소를 쓸지. 호출 시점의 값이므로 화면에서는 useDemoMode를 함께 구독한다. */
export function shouldUseMock(): boolean {
  return !isApiEnabled || isDemoMode();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 뒤로 가기로 되살아난 화면(bfcache)은 그사이 같은 탭에서 바뀐 체험 상태를 모른다. 새로 읽어 맞춘다.
  const handlePageShow = (event: PageTransitionEvent) => {
    const stored = readStored();
    if (event.persisted && stored !== null && stored !== isDemoMode())
      window.location.reload();
  };
  window.addEventListener("pageshow", handlePageShow);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("pageshow", handlePageShow);
  };
}

const getServerSnapshot = () => false;

/** 체험 중인지. 서버 렌더와 하이드레이션 중에는 false다(이때 토큰도 '아직 모름'이다). */
export function useDemoMode(): boolean {
  return useSyncExternalStore(subscribe, isDemoMode, getServerSnapshot);
}
