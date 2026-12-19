"use client";

import { useEffect, useRef, useState } from "react";
import { useInstallments } from "../../_features/installments/queries";
import { useRecurringRules } from "../../_features/recurring/queries";
import type { RecurringRule } from "../../_features/recurring/types";
import { type RecurringDrawerTab, useRecurringDrawer } from "../../_stores";
import InstallmentPanel from "../installments/InstallmentPanel";
import { focusFirstElement, useDialogFocus } from "../ui/useDialogFocus";
import RecurringRuleForm from "./RecurringRuleForm";
import RecurringRuleList, { RuleListSkeleton } from "./RecurringRuleList";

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

const TABS: { value: RecurringDrawerTab; label: string }[] = [
  { value: "recurring", label: "정기" },
  { value: "installments", label: "할부" },
];

/** 위쪽 2탭(정기 · 할부). 세그먼트와 같은 모양의 tablist. */
function DrawerTabs({
  tab,
  counts,
  onChange,
}: {
  tab: RecurringDrawerTab;
  counts: Record<RecurringDrawerTab, number | undefined>;
  onChange: (tab: RecurringDrawerTab) => void;
}) {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = tab === "recurring" ? "installments" : "recurring";
    onChange(next);
    document.getElementById(`recurring-drawer-tab-${next}`)?.focus();
  };

  return (
    <div className="shrink-0 border-b border-line px-4 py-3 lg:px-6">
      <div
        role="tablist"
        aria-label="정기 · 할부"
        onKeyDown={handleKeyDown}
        className="grid grid-cols-2 gap-1 rounded-lg bg-surface p-1 ring-1 ring-line ring-inset"
      >
        {TABS.map((item) => {
          const selected = item.value === tab;
          const count = counts[item.value];
          return (
            <button
              key={item.value}
              id={`recurring-drawer-tab-${item.value}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="recurring-drawer-tabpanel"
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(item.value)}
              className={`flex h-10 items-center justify-center gap-1 rounded-md text-[14px] font-medium tabular-nums transition-[background-color,color,box-shadow] duration-[180ms] focus-visible:outline-2 focus-visible:outline-fg motion-reduce:transition-none lg:h-8 ${
                selected
                  ? "bg-canvas text-fg shadow-[0_1px_2px_rgb(0_0_0/0.08)] dark:bg-surface-hover dark:shadow-none"
                  : "text-fg-muted hover:text-fg-secondary"
              }`}
            >
              {item.label}
              <span className={selected ? "text-fg-secondary" : ""}>
                ({count ?? "–"})
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 정기 내역(반복 규칙)과 무이자 할부 관리. 위쪽 2탭(정기 · 할부). 화면(홈, 내역)마다 한 번만 마운트한다.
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
  const tab = useRecurringDrawer((state) => state.tab);
  const setTab = useRecurringDrawer((state) => state.setTab);

  const rulesQuery = useRecurringRules(isOpen);
  const installmentsQuery = useInstallments(isOpen);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocus(panelRef, isOpen, close, session);

  // 목록 ↔ 폼 전환 때 새 화면의 첫 입력(또는 첫 버튼)으로 포커스를 옮긴다.
  // 처음 열 때는 useDialogFocus가 잡으므로 viewKey가 바뀐 뒤에만.
  const lastViewKey = useRef(viewKey);
  useEffect(() => {
    if (lastViewKey.current === viewKey) return;
    lastViewKey.current = viewKey;
    if (!isOpen) return;
    focusFirstElement(panelRef.current);
  }, [viewKey, isOpen]);

  // 폼에서 지우는 중인 규칙. 다시 받은 목록에서 먼저 빠져도 목록으로 돌아갈 때까지
  // '찾지 못했어요' 안내가 비치지 않게 폼을 그대로 둔다.
  const [removingRule, setRemovingRule] = useState<RecurringRule | null>(null);
  const editingRule =
    view.kind === "edit"
      ? (rulesQuery.data?.rules.find((rule) => rule.id === view.ruleId) ??
        (removingRule?.id === view.ruleId ? removingRule : undefined))
      : undefined;

  const title =
    view.kind === "list"
      ? "정기 · 할부"
      : view.kind === "create"
        ? "정기 내역 추가"
        : "정기 내역 수정";

  let body: React.ReactNode;
  if (view.kind === "list") {
    body = (
      <>
        <DrawerTabs
          tab={tab}
          counts={{
            recurring: rulesQuery.data?.rules.length,
            installments: installmentsQuery.data?.summary.activeCount,
          }}
          onChange={setTab}
        />
        <div
          id="recurring-drawer-tabpanel"
          role="tabpanel"
          aria-labelledby={`recurring-drawer-tab-${tab}`}
          className="flex min-h-0 flex-1 flex-col"
        >
          {tab === "recurring" ? (
            <RecurringRuleList key={viewKey} query={rulesQuery} />
          ) : (
            <InstallmentPanel key={viewKey} query={installmentsQuery} />
          )}
        </div>
      </>
    );
  } else if (view.kind === "create") {
    body = <RecurringRuleForm key={viewKey} mode="create" onDone={showList} />;
  } else if (editingRule) {
    body = (
      <RecurringRuleForm
        key={viewKey}
        mode="edit"
        rule={editingRule}
        onDone={showList}
        onRemoving={setRemovingRule}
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
