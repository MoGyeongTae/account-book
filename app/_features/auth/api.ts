import { ApiError, apiRequest, isApiEnabled } from "../../_lib/apiClient";
import type { AuthCredentials, AuthMode, AuthResponse, Me } from "./types";

/*
 * 인증 API. 서버 주소는 NEXT_PUBLIC_API_BASE_URL(예: http://localhost:4000/api)이고,
 * 비어 있으면 서버 연결 전(목업 모드)으로 보고 호출하지 않는다.
 *
 * access 토큰은 응답 본문으로 받고, refresh 토큰은 서버가 httpOnly 쿠키(path=/api/auth)로 심는다.
 * 쿠키를 주고받도록 signup/login/refresh/logout에는 credentials: "include"를 쓴다.
 */
export const AUTH_ENDPOINTS: Record<AuthMode, string> = {
  login: "/auth/login",
  signup: "/auth/signup",
};

const FALLBACK_MESSAGE: Record<AuthMode, string> = {
  login: "이메일 또는 비밀번호를 확인해 주세요.",
  signup: "회원가입에 실패했습니다. 잠시 후 다시 시도해 주세요.",
};

/** POST /auth/login, /auth/signup */
export async function requestAuth(
  mode: AuthMode,
  credentials: AuthCredentials,
): Promise<AuthResponse> {
  if (!isApiEnabled) {
    throw new ApiError(
      "아직 인증 서버가 연결되지 않았습니다. 서버 연결 후 다시 시도해 주세요.",
      0,
    );
  }
  return apiRequest<AuthResponse>(AUTH_ENDPOINTS[mode], {
    method: "POST",
    body: credentials,
    credentials: "include",
    fallbackMessage: FALLBACK_MESSAGE[mode],
  });
}

/** GET /auth/me. 401이면 apiRequest가 refresh 후 한 번 재시도한다. */
export function fetchMe(): Promise<Me> {
  return apiRequest<Me>("/auth/me", { auth: true });
}

/** POST /auth/logout. refresh 토큰을 폐기하고 쿠키를 지운다(쿠키가 없어도 204). */
export function requestLogout(): Promise<void> {
  return apiRequest<void>("/auth/logout", {
    method: "POST",
    credentials: "include",
  });
}
