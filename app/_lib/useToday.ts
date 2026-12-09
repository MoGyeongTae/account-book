import { useSyncExternalStore } from "react";
import { getToday } from "./date";

const subscribe = () => () => {};

/** 오늘 날짜 (서울 기준). 렌더 중 Date 호출을 한곳으로 모은다. */
export function useToday() {
  return useSyncExternalStore(subscribe, getToday, getToday);
}
