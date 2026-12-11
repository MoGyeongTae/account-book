"use client";

import { useRef } from "react";
import type { Budget } from "../../_features/budgets/types";
import { formatMonthLabel } from "../../_lib/date";
import { useDialogFocus } from "../ui/useDialogFocus";
import BudgetForm from "./BudgetForm";

/**
 * 월 예산 편집. 모바일·태블릿(lg 미만)은 하단 바텀 시트, 데스크톱은 가운데 작은 모달.
 * 닫힌 동안에도 마운트해 두고 inert로 숨겨, 열고 닫을 때 200ms 전환이 보이게 한다.
 */
export default function BudgetDialog({
  isOpen,
  session,
  budget,
  onClose,
}: {
  isOpen: boolean;
  /** 열 때마다 바뀌어 폼을 새로 마운트한다. */
  session: number;
  budget: Budget | undefined;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocus(panelRef, isOpen, onClose, session);

  return (
    <div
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
        onClick={onClose}
        className={`absolute inset-0 bg-black/25 transition-opacity duration-200 ease-out motion-reduce:transition-none dark:bg-black/55 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="budget-dialog-title"
        className={`absolute inset-x-0 bottom-0 flex max-h-[calc(100dvh-2.5rem)] flex-col rounded-t-2xl border-t border-line bg-canvas pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] shadow-[0_-8px_24px_rgb(0_0_0/0.08)] transition-[translate,scale,opacity] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none lg:inset-x-auto lg:bottom-auto lg:left-1/2 lg:top-1/2 lg:w-[400px] lg:max-w-[calc(100vw-2rem)] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-xl lg:border lg:px-0 lg:shadow-[0_12px_32px_rgb(0_0_0/0.10)] dark:shadow-none ${
          isOpen
            ? "translate-y-0 lg:scale-100 lg:opacity-100"
            : "translate-y-full lg:scale-[0.98] lg:opacity-0"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 lg:px-6">
          <h2
            id="budget-dialog-title"
            className="text-[16px] font-semibold tracking-tight"
          >
            {budget ? `${formatMonthLabel(budget.month)} 예산` : "예산"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="-mr-2 inline-flex size-10 items-center justify-center rounded-md text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none lg:size-8"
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

        {budget && (
          <BudgetForm key={session} budget={budget} onDone={onClose} />
        )}
      </div>
    </div>
  );
}
