const PARAM = "demo";

/**
 * 주소에 demo=1이 있으면 demo만 지우고 true를 돌려준다. 다른 쿼리와 hash는 글자 그대로 둔다.
 * useSearchParams 대신 window.location을 읽어 정적 export에 Suspense 경계가 필요 없게 한다.
 */
export function consumeDemoLink(): boolean {
  const { pathname, search, hash } = window.location;
  if (new URLSearchParams(search).get(PARAM) !== "1") return false;
  const rest = search
    .slice(1)
    .split("&")
    .filter((pair) => pair !== "" && !new URLSearchParams(pair).has(PARAM))
    .join("&");
  // Next 라우터가 감싼 replaceState라서 라우터의 현재 주소도 함께 바뀐다.
  window.history.replaceState(
    null,
    "",
    `${pathname}${rest ? `?${rest}` : ""}${hash}`,
  );
  return true;
}
