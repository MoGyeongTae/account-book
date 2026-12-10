/*
 * access 토큰 보관소 (오너 확정 혼합형).
 * - access 토큰: localStorage에 두고 앱을 열 때 복원한다.
 * - refresh 토큰: 서버가 httpOnly 쿠키로만 주고받는다. 프론트는 읽지도 저장하지도 않는다.
 * 서버 컴포넌트에서도 import될 수 있으므로 React 훅은 useAccessToken.ts에 둔다.
 * 같은 탭의 변경은 listeners로, 다른 탭의 변경은 storage 이벤트로 구독자에게 알린다.
 */
const STORAGE_KEY = "account-book:access-token";

const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

export function getAccessToken(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // 사파리 개인 정보 보호 모드 등에서 접근이 막히면 로그인하지 않은 것으로 본다.
    return null;
  }
}

export function setAccessToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(STORAGE_KEY, token);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 저장에 실패해도 앱은 계속 동작한다. 다음 새로고침에서 다시 로그인하게 된다.
  }
  notify();
}

/** useAccessToken 훅이 구독한다. */
export function subscribeAccessToken(listener: () => void) {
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

export function clearAccessToken() {
  setAccessToken(null);
}
