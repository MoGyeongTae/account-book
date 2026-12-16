"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMe } from "../../_features/auth/queries";
import { useAccessToken } from "../../_features/auth/useAccessToken";
import { isApiEnabled } from "../../_lib/apiClient";
import { useIsClient } from "../../_lib/useIsClient";

/*
 * 실연동 모드의 화면 접근 제어. 목업 모드에서는 아무것도 막지 않는다.
 * 토큰 상태가 '아직 모름'(하이드레이션 전)일 때는 리다이렉트하지 않고 로딩만 보여 줘서
 * 깜빡임과 /login ↔ / 왕복 루프를 막는다.
 */

function SessionLoading({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex flex-1 items-center justify-center gap-2 py-24 text-[13px] text-fg-muted"
    >
      <span
        aria-hidden="true"
        className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
      />
      {label}
    </div>
  );
}

/** 로그인해야 볼 수 있는 화면. 토큰이 없으면 /login으로 보낸다. */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const token = useAccessToken();
  const isClient = useIsClient();
  const shouldRedirect = isApiEnabled && token === null;

  useEffect(() => {
    if (shouldRedirect) router.replace("/login");
  }, [shouldRedirect, router]);

  // 정적 export HTML에는 빌드한 날의 '오늘'이 박히므로, 목업 모드도 마운트 뒤에 그린다.
  if (!isApiEnabled) {
    return isClient ? children : <SessionLoading label="불러오는 중…" />;
  }
  if (!token) return <SessionLoading label="로그인 상태를 확인하는 중…" />;
  return children;
}

/**
 * 로그인 화면. 이미 로그인했으면(토큰이 있고 /auth/me가 성공하면) 홈으로 보낸다.
 * 토큰이 낡았으면 /auth/me → refresh 실패로 토큰이 지워지고 폼이 보인다.
 */
export function RedirectIfAuthenticated({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const token = useAccessToken();
  const me = useMe();
  const isAuthenticated = isApiEnabled && Boolean(token) && me.isSuccess;

  useEffect(() => {
    if (isAuthenticated) router.replace("/");
  }, [isAuthenticated, router]);

  if (!isApiEnabled) return children;
  if (token === undefined || isAuthenticated || (token && me.isPending)) {
    return <SessionLoading label="로그인 상태를 확인하는 중…" />;
  }
  return children;
}
