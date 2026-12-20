import { isDemoMode } from "../_features/auth/demoMode";
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from "../_features/auth/session";
import { API_BASE_URL, isApiEnabled } from "./apiBase";
import { getSessionEpoch, holdIfStale } from "./sessionEpoch";

export { isApiEnabled };

/*
 * 공통 API 클라이언트. 모든 서버 호출은 apiRequest를 거친다.
 *
 * - NEXT_PUBLIC_API_BASE_URL(예: http://localhost:4000/api)이 있으면 실연동 모드,
 *   없으면 각 기능의 목업으로 폴백한다(isApiEnabled).
 * - auth: true 요청에는 Authorization: Bearer <accessToken>을 붙인다.
 * - 401이 오면 POST /auth/refresh로 새 access 토큰을 받아 원래 요청을 한 번만 다시 보낸다.
 *   동시에 여러 요청이 401을 받아도 진행 중인 refresh Promise 하나만 공유한다(single-flight).
 *   서버가 refresh 토큰을 rotation하고 재사용을 감지하므로, 같은 쿠키로 refresh가
 *   두 번 나가면 모든 기기에서 로그아웃되기 때문이다.
 * - refresh가 401이면 세션 만료로 보고 토큰을 지운 뒤 등록된 핸들러(캐시 비우기, /login 이동)를 부른다.
 *   500 같은 일시적 실패는 서버가 쿠키를 남기므로 로그아웃시키지 않는다.
 * - 체험 중에는 어떤 요청도 내보내지 않는다. 각 기능이 목업을 고르므로 여기까지 오지 않는 것이 정상이고,
 *   빠뜨린 곳이 있어도 막는 마지막 안전장치다.
 * - 기다리는 동안 세션이 바뀌면(체험 시작·종료, 로그인) 그 요청은 버린다(sessionEpoch.ts).
 */

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const NETWORK_ERROR_MESSAGE =
  "서버에 연결할 수 없습니다. 네트워크 상태를 확인하고 다시 시도해 주세요.";
const SESSION_EXPIRED_MESSAGE =
  "로그인이 만료되었습니다. 다시 로그인해 주세요.";
const LOGIN_REQUIRED_MESSAGE = "로그인이 필요합니다.";
const DEMO_BLOCKED_MESSAGE = "체험 중에는 서버에 연결하지 않습니다.";

function defaultMessage(status: number) {
  if (status >= 500)
    return "서버에 일시적인 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.";
  if (status === 404) return "요청한 내역을 찾을 수 없습니다.";
  return "요청을 처리하지 못했습니다. 입력값을 확인해 주세요.";
}

/** Nest 에러 본문 { message: string | string[] }에서 표시할 한국어 메시지를 뽑는다. */
async function readErrorMessage(response: Response, fallback?: string) {
  try {
    const body = (await response.json()) as { message?: unknown };
    const { message } = body;
    if (Array.isArray(message)) {
      const lines = message.filter(
        (line): line is string => typeof line === "string" && line !== "",
      );
      if (lines.length > 0) return [...new Set(lines)].join("\n");
    } else if (typeof message === "string" && message !== "") {
      return message;
    }
  } catch {
    // 본문이 JSON이 아니면 기본 메시지를 쓴다.
  }
  return fallback ?? defaultMessage(response.status);
}

let sessionExpiredHandler: (() => void) | null = null;

/** 세션 만료 시 할 일(React Query 캐시 비우기, /login 이동)을 앱에서 등록한다. */
export function setSessionExpiredHandler(handler: (() => void) | null) {
  sessionExpiredHandler = handler;
}

function expireSession() {
  clearAccessToken();
  sessionExpiredHandler?.();
}

type AuthResponseBody = { accessToken: string };

/** 서버로 나가는 유일한 통로. 이전 세션의 요청이면 응답이 와도 끝나지 않는다. */
async function fetchApi(path: string, init: RequestInit): Promise<Response> {
  if (isDemoMode()) throw new ApiError(DEMO_BLOCKED_MESSAGE, 0);
  const epoch = getSessionEpoch();
  try {
    return await fetch(`${API_BASE_URL}${path}`, init);
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0);
  } finally {
    await holdIfStale(epoch);
  }
}

let pendingRefresh: { epoch: number; promise: Promise<string> } | null = null;

async function requestRefresh(): Promise<string> {
  const epoch = getSessionEpoch();
  const response = await fetchApi("/auth/refresh", {
    method: "POST",
    credentials: "include",
  });

  if (response.status === 401) {
    expireSession();
    throw new ApiError(SESSION_EXPIRED_MESSAGE, 401);
  }
  if (!response.ok) {
    throw new ApiError(await readErrorMessage(response), response.status);
  }

  const { accessToken } = (await response.json()) as AuthResponseBody;
  await holdIfStale(epoch);
  setAccessToken(accessToken);
  return accessToken;
}

/**
 * 새 access 토큰을 받는다. 진행 중인 refresh가 있으면 그 Promise를 함께 기다린다.
 * 이전 세션의 refresh는 끝나지 않으므로 기다리지 않고 새로 보낸다.
 */
function refreshAccessToken(): Promise<string> {
  const epoch = getSessionEpoch();
  if (pendingRefresh?.epoch !== epoch) {
    const promise = requestRefresh().finally(() => {
      pendingRefresh = null;
    });
    pendingRefresh = { epoch, promise };
  }
  return pendingRefresh.promise;
}

type ApiRequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Bearer 토큰을 붙이고, 401이면 refresh 후 한 번 재시도한다. */
  auth?: boolean;
  /** refresh 쿠키가 오가야 하는 /auth/* 요청에 쓴다. */
  credentials?: RequestCredentials;
  /** 응답 본문 message가 없을 때 쓸 메시지 */
  fallbackMessage?: string;
};

function send(path: string, options: ApiRequestOptions, token: string | null) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  return fetchApi(path, {
    method: options.method ?? "GET",
    headers,
    credentials: options.credentials,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  if (!isApiEnabled) {
    throw new ApiError("API 서버 주소가 설정되지 않았습니다.", 0);
  }
  // 토큰을 보기 전에 막는다. 체험 중에는 토큰이 없어도 세션 만료로 처리하면 안 된다.
  if (isDemoMode()) throw new ApiError(DEMO_BLOCKED_MESSAGE, 0);

  const epoch = getSessionEpoch();
  try {
    return await requestJson<T>(path, options);
  } finally {
    // 본문을 읽는 사이에 세션이 바뀐 경우까지 버린다.
    await holdIfStale(epoch);
  }
}

async function requestJson<T>(
  path: string,
  options: ApiRequestOptions,
): Promise<T> {
  let response: Response;
  if (options.auth) {
    const token = getAccessToken();
    if (!token) {
      expireSession();
      throw new ApiError(LOGIN_REQUIRED_MESSAGE, 401);
    }
    response = await send(path, options, token);

    if (response.status === 401) {
      // 이 요청이 나간 사이에 다른 요청이 이미 토큰을 갱신했다면 refresh 없이 새 토큰으로 재시도한다.
      const current = getAccessToken();
      const nextToken =
        current && current !== token ? current : await refreshAccessToken();
      response = await send(path, options, nextToken);
      if (response.status === 401) {
        expireSession();
        throw new ApiError(SESSION_EXPIRED_MESSAGE, 401);
      }
    }
  } else {
    response = await send(path, options, null);
  }

  if (!response.ok) {
    throw new ApiError(
      await readErrorMessage(response, options.fallbackMessage),
      response.status,
    );
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
