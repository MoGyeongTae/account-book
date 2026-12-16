/**
 * 경로 비교용 정규화. 정적 export(`trailingSlash: true`)에서는 `/stats/`, `/login/`처럼
 * 끝에 `/`가 붙어 들어오므로, 루트(`/`)를 빼고 끝 `/`를 떼어 `/stats`, `/login`으로 맞춘다.
 */
export function normalizePathname(pathname: string | null | undefined): string {
  if (!pathname) return "/";
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}
