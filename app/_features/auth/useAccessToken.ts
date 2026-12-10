"use client";

import { useSyncExternalStore } from "react";
import { getAccessToken, subscribeAccessToken } from "./session";

/** 서버 렌더와 하이드레이션 중에는 localStorage를 읽을 수 없으므로 '아직 모름'이다. */
const getServerSnapshot = () => undefined;

/**
 * 현재 access 토큰.
 * - undefined: 하이드레이션 전이라 아직 모름 (리다이렉트하지 말고 로딩을 보여 준다)
 * - null: 토큰 없음 (로그인하지 않음)
 * - string: 토큰 있음
 */
export function useAccessToken(): string | null | undefined {
  return useSyncExternalStore(
    subscribeAccessToken,
    getAccessToken,
    getServerSnapshot,
  );
}
