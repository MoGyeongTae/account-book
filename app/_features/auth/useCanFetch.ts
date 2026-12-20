import { isApiEnabled } from "../../_lib/apiBase";
import { useDemoMode } from "./demoMode";
import { useAccessToken } from "./useAccessToken";

/**
 * 데이터 query를 실행해도 되는지. 목업·체험이면 늘, 실연동이면 토큰이 있을 때만.
 * shouldUseMock()을 렌더에서 바로 읽으면 하이드레이션 때 서버 HTML과 어긋나므로 구독한 값을 쓴다.
 */
export function useCanFetch(): boolean {
  const token = useAccessToken();
  const isDemo = useDemoMode();
  return !isApiEnabled || isDemo || Boolean(token);
}
