"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { consumeDemoLink } from "../../_features/auth/demoLink";
import { isDemoMode, useDemoMode } from "../../_features/auth/demoMode";
import { useMe } from "../../_features/auth/queries";
import { getAccessToken } from "../../_features/auth/session";
import { endDemo, startDemo } from "../../_features/auth/sessionSwitch";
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

/**
 * 로그인하거나 체험 중이어야 볼 수 있는 화면. 둘 다 아니면 /login으로 보낸다.
 * 로그인하지 않고 ?demo=1로 들어왔으면 보내지 않고 그 자리에서 체험을 시작한다.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useAccessToken();
  const isDemo = useDemoMode();
  const isClient = useIsClient();

  useEffect(() => {
    // 토큰을 읽기 전에는 로그인한 사용자일 수 있으므로 아무것도 정하지 않는다.
    if (!isApiEnabled || token === undefined) return;
    const isDemoLink = consumeDemoLink();
    // 렌더 뒤에 바뀌었을 수 있으니 지금 값으로 정한다.
    if (isDemoMode() || getAccessToken() !== null) return;
    if (isDemoLink) startDemo(queryClient);
    else router.replace("/login");
  }, [token, isDemo, queryClient, router]);

  // 정적 export HTML에는 빌드한 날의 '오늘'이 박히므로, 목업 모드도 마운트 뒤에 그린다.
  if (!isApiEnabled) {
    return isClient ? children : <SessionLoading label="불러오는 중…" />;
  }
  if (!token && !isDemo)
    return <SessionLoading label="로그인 상태를 확인하는 중…" />;
  return children;
}

/**
 * 로그인 화면. 이미 로그인했으면(토큰이 있고 /auth/me가 성공하면) 홈으로 보낸다.
 * 체험 중에 들어오면 체험을 끝낸다(헤더의 체험 종료, 주소 직접 입력, 뒤로 가기 모두).
 * 토큰이 낡았으면 /auth/me → refresh 실패로 토큰이 지워지고 폼이 보인다.
 */
export function RedirectIfAuthenticated({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useAccessToken();
  const me = useMe();

  // 들어올 때 한 번만. 이 화면에서 '둘러보기'로 시작한 체험은 끝내지 않는다.
  useEffect(() => {
    if (isDemoMode()) endDemo(queryClient);
  }, [queryClient]);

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
