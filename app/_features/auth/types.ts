export type AuthMode = "login" | "signup";

export type AuthCredentials = {
  email: string;
  password: string;
};

/** NestJS /auth 응답 본문. refresh 토큰은 본문이 아니라 httpOnly 쿠키로 온다. */
export type AuthResponse = {
  accessToken: string;
  user?: { id: string; email: string };
};
