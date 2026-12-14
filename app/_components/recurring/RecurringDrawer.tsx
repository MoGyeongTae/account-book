"use client";

import { useEffect, useRef } from "react";
import { useRecurringRules } from "../../_features/recurring/queries";
import { useRecurringDrawer } from "../../_stores";
import { useDialogFocus } from "../ui/useDialogFocus";
import RecurringRuleForm from "./RecurringRuleForm";
import RecurringRuleList, { RuleListSkeleton } from "./RecurringRuleList";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function IconButton({
  label,
  onClick,
  children,
  className = "",
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`inline-flex size-10 items-center justify-center rounded-md text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none lg:size-8 ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * 정기 내역(반복 규칙) 관리. 홈에서 한 번만 마운트한다.
 * 모바일·태블릿(lg 미만)은 하단 바텀 시트, 데스크톱은 우측 드로어(내역 시트와 같은 모양).
 * 목록 ↔ 추가/수정 폼을 같은 패널 안에서 바꿔 보여 준다.
 */
export default function RecurringDrawer() {
  const isOpen = useRecurringDrawer((state) => state.isOpen);
  const session = useRecurringDrawer((state) => state.session);
  const viewKey = useRecurringDrawer((state) => state.viewKey);
  const view = useRecurringDrawer((state) => state.view);
  const close = useRecurringDrawer((state) => state.close);
  const showList = useRecurringDrawer((state) => state.showList);

  const rulesQuery = useRecurringRules(isOpen);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocus(panelRef, isOpen, close, session);

  // 목록 ↔ 폼 전환 때 새 화면의 첫 입력(또는 첫 버튼)으로 포커스를 옮긴다.
  // 처음 열 때는 useDialogFocus가 잡으므로 viewKey가 바뀐 뒤에만.
  const lastViewKey = useRef(viewKey);
  useEffect(() => {
    if (lastViewKey.current === viewKey) return;
    lastViewKey.current = viewKey;
    if (!isOpen) return;
    const panel = panelRef.current;
    const target =
      panel?.querySelector<HTMLElement>("[data-autofocus]") ??
      panel?.querySelector<HTMLElement>(FOCUSABLE);
    target?.focus({ preventScroll: true });
  }, [viewKey, isOpen]);

  const editingRule =
    view.kind === "edit"
      ? rulesQuery.data?.rules.find((rule) => rule.id === view.ruleId)
      : undefined;

  const title =
    view.kind === "list"
      ? "정기 내역"
      : view.kind === "create"
        ? "정기 내역 추가"
        : "정기 내역 수정";

  let body: React.ReactNode;
  if (view.kind === "list") {
    body = <RecurringRuleList key={viewKey} query={rulesQuery} />;
  } else if (view.kind === "create") {
    body = <RecurringRuleForm key={viewKey} mode="create" onDone={showList} />;
  } else if (editingRule) {
    body = (
      <RecurringRuleForm
        key={viewKey}
        mode="edit"
        rule={editingRule}
        onDone={showList}
      />
    );
  } else {
    body = rulesQuery.isPending ? (
      <div className="px-4 lg:px-6">
        <RuleListSkeleton />
      </div>
    ) : (
      <p className="px-4 py-6 text-[13px] text-fg-muted lg:px-6">
        {rulesQuery.isError
          ? rulesQuery.error.message
          : "정기 내역을 찾지 못했어요. 이미 삭제되었을 수 있어요."}
      </p>
    );
  }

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
        onClick={close}
        className={`absolute inset-0 bg-black/25 transition-opacity duration-200 ease-out motion-reduce:transition-none dark:bg-black/55 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="recurring-drawer-title"
        className={`absolute inset-x-0 bottom-0 flex max-h-[calc(100dvh-2.5rem)] flex-col rounded-t-2xl border-t border-line bg-canvas pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] shadow-[0_-8px_24px_rgb(0_0_0/0.08)] transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none lg:inset-x-auto lg:inset-y-0 lg:right-0 lg:max-h-none lg:w-[420px] lg:max-w-full lg:rounded-none lg:border-t-0 lg:border-l lg:pl-0 lg:shadow-[-8px_0_24px_rgb(0_0_0/0.06)] dark:shadow-none ${
          isOpen
            ? "translate-y-0 lg:translate-x-0"
            : "translate-y-full lg:translate-x-full lg:translate-y-0"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-1">
            {view.kind !== "list" && (
              <IconButton
                label="정기 내역 목록으로"
                onClick={showList}
                className="-ml-2"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4"
                  aria-hidden="true"
                >
                  <path d="M12 5l-5 5 5 5" />
                </svg>
              </IconButton>
            )}
            <h2
              id="recurring-drawer-title"
              className="truncate text-[16px] font-semibold tracking-tight"
            >
              {title}
            </h2>
          </div>
          <IconButton label="닫기" onClick={close} className="-mr-2">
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
          </IconButton>
        </div>

        {body}
      </div>
    </div>
  );
}
