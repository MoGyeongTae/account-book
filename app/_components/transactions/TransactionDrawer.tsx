"use client";

import { useEffect, useRef } from "react";
import type { Transaction } from "../../_features/transactions/types";
import { useAppStore, useTransactionDrawer } from "../../_stores";
import TransactionForm from "./TransactionForm";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * 내역 추가/수정/삭제 시트. 홈에서 한 번만 마운트한다.
 * 모바일·태블릿(lg 미만)은 하단 바텀 시트, 데스크톱은 우측 드로어.
 */
export default function TransactionDrawer() {
  const isOpen = useTransactionDrawer((state) => state.isOpen);
  const session = useTransactionDrawer((state) => state.session);
  const target = useTransactionDrawer((state) => state.target);
  const close = useTransactionDrawer((state) => state.close);
  const setSelectedDate = useAppStore((state) => state.setSelectedDate);

  const panelRef = useRef<HTMLDivElement>(null);

  // 열릴 때: 첫 입력에 포커스, ESC 닫기, Tab 순환. 닫힐 때: 원래 위치로 포커스 복귀.
  useEffect(() => {
    if (!isOpen) return;
    const panel = panelRef.current;
    if (!panel) return;

    const returnTo =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const first =
      panel.querySelector<HTMLElement>("[data-autofocus]") ??
      panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    first?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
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
      root.style.overflow = previousOverflow;
      // 삭제로 원래 행이 사라졌다면 복귀하지 않는다.
      if (returnTo?.isConnected) returnTo.focus({ preventScroll: true });
    };
  }, [isOpen, session, close]);

  const handleDone = (saved?: Transaction) => {
    // 저장한 날짜로 선택을 옮겨, 다른 날짜로 추가/이동한 내역도 바로 보이게 한다.
    if (saved) setSelectedDate(saved.date);
    close();
  };

  const title = target?.mode === "edit" ? "내역 수정" : "내역 추가";

  return (
    <div
      // 닫힌 뒤에는 visibility까지 숨겨, 화면 밖으로 내려간 시트가 뷰포트 변화로 드러나지 않게 한다.
      // 열 때는 즉시 보이게(포커스 이동이 가능하도록), 닫을 때만 슬라이드 아웃 뒤에 숨긴다.
      className={`fixed inset-0 z-[60] ${
        isOpen
          ? "visible"
          : "pointer-events-none invisible transition-[visibility] duration-200 motion-reduce:transition-none"
      }`}
      inert={!isOpen}
      aria-hidden={!isOpen}
    >
      <div
        aria-hidden="true"
        onClick={close}
        className={`absolute inset-0 bg-black/25 transition-opacity duration-200 ease-out motion-reduce:transition-none dark:bg-black/55 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-drawer-title"
        className={`absolute inset-x-0 bottom-0 flex pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] lg:pl-0 max-h-[calc(100dvh-2.5rem)] flex-col rounded-t-2xl border-t border-line bg-canvas shadow-[0_-8px_24px_rgb(0_0_0/0.08)] transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none lg:inset-x-auto lg:inset-y-0 lg:right-0 lg:max-h-none lg:w-[420px] lg:max-w-full lg:rounded-none lg:border-t-0 lg:border-l lg:shadow-[-8px_0_24px_rgb(0_0_0/0.06)] dark:shadow-none ${
          isOpen
            ? "translate-y-0 lg:translate-x-0"
            : "translate-y-full lg:translate-x-full lg:translate-y-0"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 lg:px-6">
          <h2
            id="transaction-drawer-title"
            className="text-[16px] font-semibold tracking-tight"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="닫기"
            className="-mr-2 inline-flex size-10 items-center lg:size-8 justify-center rounded-md text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              className="size-4"
              aria-hidden="true"
            >
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>

        {target &&
          (target.mode === "create" ? (
            <TransactionForm
              key={session}
              mode="create"
              date={target.date}
              onDone={handleDone}
            />
          ) : (
            <TransactionForm
              key={session}
              mode="edit"
              transaction={target.transaction}
              onDone={handleDone}
            />
          ))}
      </div>
    </div>
  );
}
