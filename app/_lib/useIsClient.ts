import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * 브라우저에서 마운트된 뒤에만 true.
 * 정적 export는 HTML을 빌드 때 한 번 만들므로 '오늘'에 따라 바뀌는 화면을 그대로 그리면
 * 빌드한 날짜가 박히고 하이드레이션이 어긋난다. 그런 부분은 이 값이 true일 때만 그린다.
 */
export function useIsClient() {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
