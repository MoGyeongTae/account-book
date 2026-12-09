"use client";

import { useEffect, useRef } from "react";
import type { Transaction } from "../../_features/transactions/types";
import { useAppStore, useTransactionDrawer } from "../../_stores";
import TransactionForm from "./TransactionForm";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** 내역 추가/수정/삭제 우측 드로어. 홈에서 한 번만 마운트한다. */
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

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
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
      className={`fixed inset-0 z-[60] ${isOpen ? "" : "pointer-events-none"}`}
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
        className={`absolute inset-y-0 right-0 flex w-[420px] max-w-full flex-col border-l border-line bg-canvas shadow-[-8px_0_24px_rgb(0_0_0/0.06)] transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none dark:shadow-none ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-6">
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
            className="-mr-2 inline-flex size-8 items-center justify-center rounded-md text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none"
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
