/*
 * access 토큰 보관소.
 * XSS 노출을 줄이려고 localStorage가 아닌 메모리에만 둔다. 새로고침 후에는
 * httpOnly refresh 쿠키로 /auth/refresh를 호출해 다시 받는 흐름을 전제로 한다.
 */
let accessToken: string | null = null;

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
}

/** 인증이 필요한 API 요청에 붙일 헤더. */
export function authHeaders(): HeadersInit {
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
}
