"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  getExpenseCategoryLabel,
  getIncomeCategoryLabel,
} from "../../_constants/categories";
import {
  useRemoveRecurringRule,
  useUpdateRecurringRule,
} from "../../_features/recurring/queries";
import type {
  RecurringRule,
  RecurringRuleList as RuleList,
} from "../../_features/recurring/types";
import { formatMonthShort } from "../../_lib/date";
import { formatSignedWon, formatWon } from "../../_lib/format";
import { useRecurringDrawer } from "../../_stores";
import { LoadingLabel, Skeleton } from "../ui/Skeleton";
import { SwitchTrack } from "../ui/Switch";
import {
  fieldErrorClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "../ui/styles";

const iconButtonClassName =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-md text-fg-muted transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-50 motion-reduce:transition-none lg:size-8";

function categoryLabel(rule: RecurringRule) {
  return rule.type === "income"
    ? getIncomeCategoryLabel(rule.category)
    : getExpenseCategoryLabel(rule.category);
}

function ruleName(rule: RecurringRule) {
  return rule.memo || categoryLabel(rule);
}

function describeSchedule(rule: RecurringRule) {
  const parts = [`매월 ${rule.dayOfMonth}일`, categoryLabel(rule)];
  if (rule.endMonth) parts.push(`${formatMonthShort(rule.endMonth)}까지`);
  return parts.join(" · ");
}

function RuleRow({ rule }: { rule: RecurringRule }) {
  const showEdit = useRecurringDrawer((state) => state.showEdit);
  const toggleMutation = useUpdateRecurringRule();
  const removeMutation = useRemoveRecurringRule();
  const [confirming, setConfirming] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  // 삭제 확인으로 바뀌면 확인 버튼으로, 취소하면 다시 삭제 버튼으로 포커스를 옮긴다.
  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
    else if (wasConfirming.current) deleteRef.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  // 저장하는 동안 스위치를 먼저 바꿔 보여 준다.
  const isActive = toggleMutation.isPending
    ? Boolean(toggleMutation.variables?.patch.isActive)
    : rule.isActive;
  const isBusy = toggleMutation.isPending || removeMutation.isPending;
  const error = toggleMutation.error ?? removeMutation.error;
  const isIncome = rule.type === "income";
  const name = ruleName(rule);

  if (confirming) {
    return (
      <li className="flex flex-col gap-2 border-b border-line-subtle py-3">
        <p className="text-[13px] leading-5 text-fg-secondary">
          <span className="font-medium text-fg">‘{name}’</span> 정기 내역을
          삭제할까요?
          <br />
          <span className="text-fg-muted">
            따로 수정해 저장한 달은 일반 내역으로 남아요.
          </span>
        </p>
        {removeMutation.error && (
          <p role="alert" className={fieldErrorClassName}>
            {removeMutation.error.message}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={removeMutation.isPending}
            className={`${secondaryButtonClassName} h-10 lg:h-8 lg:px-3 lg:text-[13px]`}
          >
            취소
          </button>
          <button
            type="button"
            ref={confirmRef}
            onClick={() => removeMutation.mutate(rule.id)}
            disabled={removeMutation.isPending}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-danger px-4 text-[14px] font-semibold text-canvas transition-opacity duration-[180ms] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:opacity-50 motion-reduce:transition-none lg:h-8 lg:px-3 lg:text-[13px]"
          >
            {removeMutation.isPending ? "삭제 중…" : "삭제"}
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="border-b border-line-subtle py-2.5">
      <div className="flex items-center gap-2">
        <div
          className={`min-w-0 flex-1 transition-opacity duration-[180ms] motion-reduce:transition-none ${
            isActive ? "" : "opacity-55"
          }`}
        >
          <p className="truncate text-sm text-fg">{name}</p>
          <p className="mt-0.5 truncate text-[12px] text-fg-muted tabular-nums">
            {describeSchedule(rule)}
            {!isActive && " · 꺼짐"}
          </p>
        </div>
        <span
          className={`shrink-0 text-sm font-medium tabular-nums transition-opacity duration-[180ms] motion-reduce:transition-none ${
            isIncome ? "text-income" : "text-expense"
          } ${isActive ? "" : "opacity-55"}`}
        >
          {isIncome ? "+" : "-"}
          {formatWon(rule.amount)}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={isActive}
          aria-label={`${name} 사용`}
          onClick={() =>
            toggleMutation.mutate({
              id: rule.id,
              patch: { isActive: !rule.isActive },
            })
          }
          disabled={isBusy}
          className="inline-flex h-9 shrink-0 items-center rounded-md px-1.5 transition-colors duration-[180ms] hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:cursor-wait motion-reduce:transition-none lg:h-8"
        >
          <SwitchTrack checked={isActive} />
        </button>
        <span className="-mr-2 flex shrink-0">
          <button
            type="button"
            onClick={() => showEdit(rule.id)}
            disabled={isBusy}
            aria-label={`${name} 수정`}
            className={iconButtonClassName}
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="size-4"
            >
              <path d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5Z" />
            </svg>
          </button>
          <button
            type="button"
            ref={deleteRef}
            onClick={() => setConfirming(true)}
            disabled={isBusy}
            aria-label={`${name} 삭제`}
            className={iconButtonClassName}
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="size-4"
            >
              <path d="M4 6h12M8 6V4.5h4V6M6 6l.7 9.5h6.6L14 6" />
            </svg>
          </button>
        </span>
      </div>
      {error && (
        <p role="alert" className={`${fieldErrorClassName} mt-1`}>
          {error.message}
        </p>
      )}
    </li>
  );
}

/** 정기 내역 규칙 3줄 자리 */
export function RuleListSkeleton() {
  return (
    <div>
      <ul>
        {[0, 1, 2].map((key) => (
          <li
            key={key}
            className="flex items-center gap-3 border-b border-line-subtle py-3.5"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-44" />
            </span>
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-5 w-9 rounded-full" />
          </li>
        ))}
      </ul>
      <LoadingLabel />
    </div>
  );
}

/** 정기 내역 목록. 맨 위 한 줄에 켜 둔 규칙의 한 달 합계, 아래에 '+ 정기 내역 추가'. */
export default function RecurringRuleList({
  query,
}: {
  query: UseQueryResult<RuleList>;
}) {
  const showCreate = useRecurringDrawer((state) => state.showCreate);
  const data = query.data;

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {query.isPending ? (
          <div className="flex items-center gap-2 border-b border-line px-4 py-3.5 lg:px-6">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-36" />
          </div>
        ) : (
          <p className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 border-b border-line px-4 py-3 text-[13px] text-fg-secondary tabular-nums lg:px-6">
            <span>월 정기 수입</span>
            <span className="font-semibold text-income">
              {data ? formatSignedWon(data.monthlyIncomeTotal) : "–"}
            </span>
            <span aria-hidden="true" className="mx-0.5 text-fg-muted">
              ·
            </span>
            <span>월 정기 지출</span>
            <span className="font-semibold text-expense">
              {data ? formatSignedWon(-data.monthlyExpenseTotal) : "–"}
            </span>
          </p>
        )}

        <div className="px-4 lg:px-6">
          {query.isPending ? (
            <RuleListSkeleton />
          ) : query.isError && !data ? (
            <p className="flex items-center gap-2 py-6 text-[13px] text-fg-muted">
              {query.error.message}
              <button
                type="button"
                onClick={() => query.refetch()}
                className="font-medium text-fg-secondary underline underline-offset-4 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
              >
                다시 시도
              </button>
            </p>
          ) : !data || data.rules.length === 0 ? (
            <p className="py-6 text-[13px] leading-5 text-fg-muted">
              아직 정기 내역이 없어요.
              <br />
              월급, 통신비처럼 매달 같은 날 생기는 내역을 추가해 두면 달력에
              자동으로 보여요.
            </p>
          ) : (
            <ul>
              {data.rules.map((rule) => (
                <RuleRow key={rule.id} rule={rule} />
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-line bg-canvas px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:px-6 lg:py-4">
        <button
          type="button"
          onClick={showCreate}
          className={`${primaryButtonClassName} h-11 w-full lg:h-10`}
        >
          <span aria-hidden="true">+</span> 정기 내역 추가
        </button>
      </div>
    </>
  );
}
