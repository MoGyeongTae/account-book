"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { type ToastTone, useToast } from "../../_stores";

const TOAST_DURATION_MS = 2200;

/** 시트가 올라오는 전환과 같은 길이·곡선 */
const LIFT_TRANSITION = "bottom 200ms cubic-bezier(0.32, 0.72, 0, 1)";

/**
 * 열린 시트의 하단 버튼 줄([data-drawer-footer]) 높이. 겹쳐 열렸으면 가장 큰 값, 없으면 0.
 * 닫힌 시트는 inert다. 버튼 줄은 화면 맨 아래에 붙고 높이에 safe-area가 들어 있다.
 */
function measureFooter() {
  const footers = document.querySelectorAll<HTMLElement>(
    "[data-drawer-footer]:not([inert] *)",
  );
  return Math.max(0, ...Array.from(footers, (footer) => footer.offsetHeight));
}

/**
 * 상태별 모양. 카드 배경은 상태색을 패널색에 섞은 불투명한 색이라 뒤 화면이 비치지 않는다.
 * icon은 20x20 좌표의 선 path.
 */
const toneStyles: Record<
  ToastTone,
  { card: string; badge: string; icon: string }
> = {
  success: {
    card: "border-income/30 bg-[color-mix(in_srgb,var(--income)_12%,var(--panel))]",
    badge: "bg-income/14 text-income",
    icon: "M4.5 10.5l3.75 3.75 7.25-8",
  },
  error: {
    card: "border-danger/32 bg-[color-mix(in_srgb,var(--danger)_12%,var(--panel))]",
    badge: "bg-danger/14 text-danger",
    icon: "M10 4v7.5M10 15.5v.01",
  },
  warning: {
    card: "border-caution/32 bg-[color-mix(in_srgb,var(--caution)_12%,var(--panel))]",
    badge: "bg-caution/14 text-caution",
    icon: "M10 2.75l8 14H2zM10 8v3.75M10 14.25v.01",
  },
  info: {
    card: "border-line bg-[color-mix(in_srgb,var(--fg-secondary)_10%,var(--panel))]",
    badge: "bg-fg-secondary/12 text-fg-secondary",
    icon: "M10 9v6.5M10 4.75v.01",
  },
};

/**
 * 완료 토스트. layout에 한 번만 마운트하고 모든 드로어(z-[70]까지) 위에 그린다.
 * 라이브 영역은 polite(status)와 assertive(alert) 둘을 늘 DOM에 남기고 카드를 톤에 맞는 한쪽에만
 * 넣는다. 이미 있는 영역의 role을 바꾸면 안 읽힐 수 있고, 양쪽에 넣으면 두 번 읽힌다.
 * 빈 영역은 크기가 0이고, 클릭은 카드만 받는다.
 * lg 미만에서 시트가 열려 있으면 하단 버튼 줄 위에 띄운다. 떠 있는 동안 시트가 열리거나 버튼 줄이
 * 커지면 따라 올라가지만, 저장 뒤 시트가 닫혀도 내려오지 않고 그 자리에서 사라진다.
 * 닫힐 때는 display까지 전환(transition-discrete)해 사라지는 모습이 보인 뒤에 숨긴다.
 */
export default function ToastViewport() {
  const toast = useToast((state) => state.toast);
  const isOpen = useToast((state) => state.isOpen);
  const dismiss = useToast((state) => state.dismiss);
  const toastId = toast?.id;

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(dismiss, TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [toastId, isOpen, dismiss]);

  const viewportRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!isOpen || !viewport) return;

    // 새 토스트는 전환 없이 제자리에서 나타난다.
    let lift = measureFooter();
    viewport.style.transition = "";
    viewport.style.setProperty("--toast-lift", `${lift}px`);

    const observer = new MutationObserver(() => {
      const next = measureFooter();
      if (next <= lift) return;
      lift = next;
      viewport.style.transition = LIFT_TRANSITION;
      viewport.style.setProperty("--toast-lift", `${lift}px`);
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ["inert"],
    });
    return () => observer.disconnect();
  }, [toastId, isOpen]);

  const isAlert = toast?.tone === "error";
  const card = toast && (
    <div
      key={toast.id}
      // 누를 때 포커스를 가져오지 않아, 열려 있는 드로어의 입력·포커스 트랩이 그대로 유지된다.
      onMouseDown={(event) => event.preventDefault()}
      // × 버튼 클릭(키보드 포함)도 여기로 올라와 닫힌다.
      onClick={dismiss}
      className={`min-h-12 max-w-[calc(100vw-2rem)] min-w-[280px] cursor-pointer items-center gap-2.5 rounded-[11px] border px-4 py-3 text-[14px] font-medium tracking-[-0.01em] text-fg shadow-[0_6px_20px_rgba(15,23,42,0.08)] transition-[opacity,translate,display] transition-discrete duration-[180ms] ease-out motion-reduce:transition-none sm:min-w-[300px] dark:shadow-[0_8px_24px_rgba(0,0,0,0.35)] starting:translate-y-1 starting:opacity-0 ${
        toneStyles[toast.tone].card
      } ${
        isOpen
          ? "pointer-events-auto flex translate-y-0 opacity-100"
          : "hidden translate-y-1 opacity-0"
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full ${toneStyles[toast.tone].badge}`}
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-3.5"
        >
          <path d={toneStyles[toast.tone].icon} />
        </svg>
      </span>
      <span className="min-w-0 flex-1 break-keep">{toast.message}</span>
      <button
        type="button"
        aria-label="알림 닫기"
        className="-my-1 -mr-1.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md text-fg-secondary transition-colors duration-[180ms] hover:bg-fg/8 hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none"
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          className="size-3"
          aria-hidden="true"
        >
          <path d="M5 5l10 10M15 5L5 15" />
        </svg>
      </button>
    </div>
  );

  return (
    <div
      ref={viewportRef}
      className="pointer-events-none fixed inset-x-4 bottom-[max(1rem+env(safe-area-inset-bottom),var(--toast-lift,0px)+0.75rem)] z-[80] mx-auto w-fit max-w-[calc(100vw-2rem)] md:bottom-[max(1.25rem,var(--toast-lift,0px)+0.75rem)] lg:bottom-5"
    >
      <div role="status" aria-live="polite">
        {!isAlert && card}
      </div>
      <div role="alert" aria-live="assertive">
        {isAlert && card}
      </div>
    </div>
  );
}
