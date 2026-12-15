import { type RefObject, useEffect, useEffectEvent } from "react";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** 패널 안의 [data-autofocus] 또는 첫 포커스 요소로 포커스를 옮긴다. */
export function focusFirstElement(panel: HTMLElement | null) {
  const first =
    panel?.querySelector<HTMLElement>("[data-autofocus]") ??
    panel?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
  first?.focus({ preventScroll: true });
}

/**
 * 열린 모달 패널 스택. 시트 위에 다른 시트(예: 내역 추가 위의 카테고리 관리)가 열리면
 * 맨 위 패널만 ESC·Tab을 처리해, 아래 시트가 함께 닫히거나 포커스를 빼앗지 않게 한다.
 */
const openPanels: HTMLElement[] = [];

function isTopPanel(panel: HTMLElement) {
  return openPanels[openPanels.length - 1] === panel;
}

/**
 * 모달(시트·드로어·다이얼로그) 공통 포커스 관리.
 * 열릴 때: [data-autofocus] 또는 첫 포커스 요소로 이동, ESC로 닫기, Tab 순환, 배경 스크롤 잠금.
 * 닫힐 때: 연 요소로 포커스 복귀(그 요소가 사라졌으면 생략).
 * session이 바뀌면(같은 패널을 새 내용으로 다시 열면) 처음부터 다시 잡는다.
 * 여러 모달이 겹치면 맨 위 모달만 키보드를 처리한다.
 */
export function useDialogFocus(
  panelRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
  onClose: () => void,
  session?: unknown,
) {
  const close = useEffectEvent(onClose);

  useEffect(() => {
    if (!isOpen) return;
    const panel = panelRef.current;
    if (!panel) return;

    const returnTo =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    openPanels.push(panel);
    focusFirstElement(panel);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopPanel(panel)) return;
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = [
        ...panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ].filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) return;

      const firstElement = focusable[0];
      const lastElement = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (
        event.shiftKey &&
        (active === firstElement || !panel.contains(active))
      ) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        (active === lastElement || !panel.contains(active))
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    // 모바일은 페이지가 스크롤되므로 열린 동안 배경 스크롤을 막는다.
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      const index = openPanels.lastIndexOf(panel);
      if (index !== -1) openPanels.splice(index, 1);
      root.style.overflow = previousOverflow;
      if (returnTo?.isConnected) returnTo.focus({ preventScroll: true });
    };
  }, [isOpen, session, panelRef]);
}
