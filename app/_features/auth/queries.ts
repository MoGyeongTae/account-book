import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { isApiEnabled } from "../../_lib/apiClient";
import { fetchMe, requestAuth, requestLogout } from "./api";
import { clearAccessToken, setAccessToken } from "./session";
import { useAccessToken } from "./useAccessToken";
import type { AuthCredentials, AuthMode } from "./types";

export const authKeys = {
  me: ["auth", "me"] as const,
};

export function useAuthMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      mode,
      credentials,
    }: {
      mode: AuthMode;
      credentials: AuthCredentials;
    }) => requestAuth(mode, credentials),
    onSuccess: ({ accessToken, user }) => {
      // 이전 사용자의 캐시가 남지 않도록 비우고 새 사용자로 시작한다.
      queryClient.clear();
      queryClient.setQueryData(authKeys.me, user);
      setAccessToken(accessToken);
    },
  });
}

/** 현재 사용자. 실연동 모드에서 토큰이 있을 때만 GET /auth/me를 호출한다. */
export function useMe() {
  const token = useAccessToken();
  return useQuery({
    queryKey: authKeys.me,
    queryFn: fetchMe,
    enabled: isApiEnabled && Boolean(token),
    staleTime: 5 * 60_000,
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async () => {
      try {
        await requestLogout();
      } catch {
        // 서버 호출이 실패해도 이 기기에서는 로그아웃한다.
      }
    },
    onSettled: () => {
      clearAccessToken();
      queryClient.clear();
      router.replace("/login");
    },
  });
}
