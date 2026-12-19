"use client";

import { useEffect } from "react";
import { useToast } from "../../_stores";

const TOAST_DURATION_MS = 2200;

/**
 * 완료 토스트. layout에 한 번만 마운트하고 모든 드로어(z-[70]까지) 위에 그린다.
 * 바깥 라이브 영역은 늘 DOM에 남겨 스크린 리더가 문구 변화를 읽게 하고, 클릭은 카드만 받는다.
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

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-[80] mx-auto w-fit max-w-[calc(100vw-2rem)] md:inset-x-auto md:right-5 md:bottom-5 md:mx-0"
    >
      {toast && (
        <div
          key={toast.id}
          // 누를 때 포커스를 가져오지 않아, 열려 있는 드로어의 입력·포커스 트랩이 그대로 유지된다.
          onMouseDown={(event) => event.preventDefault()}
          // × 버튼 클릭(키보드 포함)도 여기로 올라와 닫힌다.
          onClick={dismiss}
          className={`cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-panel px-3.5 py-2.5 text-[13px] font-medium text-fg shadow-sm transition-[opacity,translate,display] transition-discrete duration-[180ms] ease-out motion-reduce:transition-none starting:translate-y-1 starting:opacity-0 ${
            isOpen
              ? "pointer-events-auto flex translate-y-0 opacity-100"
              : "hidden translate-y-1 opacity-0"
          }`}
        >
          <span
            aria-hidden="true"
            className={`size-2 shrink-0 rounded-full ${
              toast.tone === "error" ? "bg-danger" : "bg-income"
            }`}
          />
          <span className="min-w-0">{toast.message}</span>
          <button
            type="button"
            aria-label="알림 닫기"
            className="-my-1 -mr-1.5 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-muted transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none"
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
      )}
    </div>
  );
}
