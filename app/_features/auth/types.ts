export type AuthMode = "login" | "signup";

export type AuthCredentials = {
  email: string;
  password: string;
};

export type AuthUser = { id: string; email: string };

/** NestJS /api/auth 응답 본문. refresh 토큰은 본문이 아니라 httpOnly 쿠키로 온다. */
export type AuthResponse = {
  accessToken: string;
  user: AuthUser;
};

/** GET /api/auth/me */
export type Me = AuthUser & { createdAt?: string };
