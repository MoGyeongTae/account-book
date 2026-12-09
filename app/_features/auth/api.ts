import type { AuthCredentials, AuthMode, AuthResponse } from "./types";

/** 예: http://localhost:4000. 비어 있으면 서버 연결 전으로 보고 호출하지 않는다. */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export const AUTH_ENDPOINTS: Record<AuthMode, string> = {
  login: "/auth/login",
  signup: "/auth/signup",
};

export class AuthError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

const FALLBACK_MESSAGE: Record<AuthMode, string> = {
  login: "이메일 또는 비밀번호를 확인해 주세요.",
  signup: "회원가입에 실패했습니다. 잠시 후 다시 시도해 주세요.",
};

async function readErrorMessage(response: Response, mode: AuthMode) {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    const message = Array.isArray(body.message)
      ? body.message[0]
      : body.message;
    return message || FALLBACK_MESSAGE[mode];
  } catch {
    return FALLBACK_MESSAGE[mode];
  }
}

/**
 * POST /auth/login, /auth/signup.
 * access 토큰은 응답 본문으로 받고, refresh 토큰은 서버가 httpOnly 쿠키로 심는다.
 * 쿠키를 주고받도록 credentials: "include"를 쓴다.
 */
export async function requestAuth(
  mode: AuthMode,
  credentials: AuthCredentials,
): Promise<AuthResponse> {
  if (!API_BASE_URL) {
    throw new AuthError(
      "아직 인증 서버가 연결되지 않았습니다. 서버 연결 후 다시 시도해 주세요.",
    );
  }

  const response = await fetch(`${API_BASE_URL}${AUTH_ENDPOINTS[mode]}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    throw new AuthError(
      await readErrorMessage(response, mode),
      response.status,
    );
  }
  return (await response.json()) as AuthResponse;
}
