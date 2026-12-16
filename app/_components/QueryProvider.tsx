"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, setSessionExpiredHandler } from "../_lib/apiClient";
import { normalizePathname } from "../_lib/pathname";

/** 4xx(인증·검증 오류)는 다시 시도해도 같으므로 바로 보여 주고, 네트워크·5xx만 한 번 더 시도한다. */
function shouldRetry(failureCount: number, error: Error) {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500)
    return false;
  return failureCount < 1;
}

export default function QueryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 60_000, retry: shouldRetry },
        },
      }),
  );

  // refresh까지 실패하면(apiClient가 토큰을 지운 뒤) 캐시를 비우고 로그인 화면으로 보낸다.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      queryClient.clear();
      if (normalizePathname(window.location.pathname) !== "/login")
        router.replace("/login");
    });
    return () => setSessionExpiredHandler(null);
  }, [queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
