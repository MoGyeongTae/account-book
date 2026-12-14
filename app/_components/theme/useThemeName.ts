import { useSyncExternalStore } from "react";

export type ThemeName = "light" | "dark";

function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function getSnapshot(): ThemeName {
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

const getServerSnapshot = (): ThemeName => "light";

/** <html data-theme>을 따라가는 현재 테마. 캔버스처럼 CSS 변수를 직접 못 쓰는 곳에서 다시 그릴 때 쓴다. */
export function useThemeName() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
