"use client";

import { type FormEvent, useId, useState } from "react";
import {
  CYCLE_START_DAY_MAX,
  CYCLE_START_DAY_MIN,
  DEFAULT_CYCLE_START_DAY,
  formatPeriod,
  resolveBudgetPeriod,
} from "../../_features/budgets/period";
import {
  useBudgetSettings,
  useRemoveBudget,
  useSaveBudget,
  useSaveBudgetChanges,
} from "../../_features/budgets/queries";
import {
  type Budget,
  hasOwnBudget,
  MAX_BUDGET,
  MIN_BUDGET,
} from "../../_features/budgets/types";
import { formatMonthShort } from "../../_lib/date";
import { formatNumber } from "../../_lib/format";
import {
  fieldErrorClassName,
  fieldLabelClassName,
  inputClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "../ui/styles";

/** 10억은 10자리라서 그보다 긴 입력은 받지 않는다. */
const MAX_DIGITS = String(MAX_BUDGET).length;

const START_DAY_OPTIONS = Array.from(
  { length: CYCLE_START_DAY_MAX - CYCLE_START_DAY_MIN + 1 },
  (_, index) => CYCLE_START_DAY_MIN + index,
);

const textActionClassName =
  "-mx-2 inline-flex h-9 items-center rounded-md px-2 text-[13px] font-medium text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-50 motion-reduce:transition-none lg:h-8";

function describe(budget: Budget) {
  if (budget.amount === null) return "정한 예산은 다음 달에도 이어서 적용돼요.";
  if (budget.isInherited && budget.sourceMonth) {
    return `${formatMonthShort(budget.sourceMonth, budget.month)} 예산을 이어받고 있어요. 저장하면 이 달부터 바뀌어요.`;
  }
  return "이 달에 정한 예산이에요. 다음 달에도 이어서 적용돼요.";
}

export default function BudgetForm({
  budget,
  onDone,
}: {
  budget: Budget;
  onDone: () => void;
}) {
  const formId = useId();
  const [amountDigits, setAmountDigits] = useState(
    budget.amount === null ? "" : String(budget.amount),
  );
  const [error, setError] = useState<string | null>(null);

  // 폼은 열 때마다 새로 마운트되므로 그때의 시작일을 초기값으로 잡는다.
  const settings = useBudgetSettings();
  const savedStartDay =
    settings.data?.cycleStartDay ??
    budget.cycleStartDay ??
    DEFAULT_CYCLE_START_DAY;
  const [startDay, setStartDay] = useState(savedStartDay);
  const isStartDayChanged = startDay !== savedStartDay;

  const changesMutation = useSaveBudgetChanges();
  const saveMutation = useSaveBudget();
  const removeMutation = useRemoveBudget();
  const isBusy =
    changesMutation.isPending ||
    saveMutation.isPending ||
    removeMutation.isPending;
  const submitError =
    changesMutation.error ?? saveMutation.error ?? removeMutation.error;
  const isClearing = saveMutation.isPending;

  const { month } = budget;
  const canFollowPrevious = hasOwnBudget(budget);

  const handleAmountChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    setAmountDigits(digits.slice(0, MAX_DIGITS));
    if (error) setError(null);
  };

  const run = async (action: () => Promise<unknown>) => {
    if (isBusy) return;
    try {
      await action();
      onDone();
    } catch {
      // 에러 메시지는 submitError로 표시한다.
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // 예산 없이 시작일만 바꿀 수도 있다.
    if (amountDigits === "" && budget.amount === null && isStartDayChanged) {
      setError(null);
      run(() =>
        changesMutation.mutateAsync({ month, cycleStartDay: startDay }),
      );
      return;
    }
    const amount = Number(amountDigits);
    let nextError: string | null = null;
    if (amountDigits === "") nextError = "예산 금액을 입력해 주세요.";
    else if (!Number.isFinite(amount) || amount < MIN_BUDGET)
      nextError = "0원보다 큰 금액을 입력해 주세요.";
    else if (amount > MAX_BUDGET)
      nextError = `예산은 ${formatNumber(MAX_BUDGET)}원 이하로 입력해 주세요.`;
    setError(nextError);
    if (nextError) {
      document.getElementById(`${formId}-amount`)?.focus();
      return;
    }
    // 시작일만 바꾼 경우 금액은 보내지 않아, 이어받던 예산이 이 달 기록으로 굳지 않게 한다.
    const skipAmount = isStartDayChanged && amount === budget.amount;
    run(() =>
      changesMutation.mutateAsync({
        month,
        amount: skipAmount ? undefined : amount,
        cycleStartDay: isStartDayChanged ? startDay : undefined,
      }),
    );
  };

  const previewPeriod = resolveBudgetPeriod(month, startDay);

  const errorId = `${formId}-amount-error`;
  const hintId = `${formId}-amount-hint`;
  const startDayId = `${formId}-start-day`;
  const previewId = `${formId}-start-day-preview`;

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col"
      aria-busy={isBusy}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-5 lg:px-6">
        <p className="text-[13px] leading-5 text-fg-secondary">
          {describe(budget)}
        </p>

        <div className="flex flex-col gap-2">
          <label htmlFor={`${formId}-amount`} className={fieldLabelClassName}>
            월 예산
          </label>
          <div className="relative">
            <input
              id={`${formId}-amount`}
              data-autofocus
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={
                amountDigits === "" ? "" : formatNumber(Number(amountDigits))
              }
              onChange={(event) => handleAmountChange(event.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : hintId}
              disabled={isBusy}
              className={`${inputClassName} h-12 pr-10 text-right text-[20px] font-semibold tracking-tight tabular-nums lg:text-[20px]`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[15px] font-medium text-fg-muted"
            >
              원
            </span>
          </div>
          {error ? (
            <p id={errorId} className={fieldErrorClassName}>
              {error}
            </p>
          ) : (
            <p id={hintId} className="text-[12px] text-fg-muted">
              1원부터 10억 원까지 입력할 수 있어요.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={startDayId} className={fieldLabelClassName}>
            월 기준일
          </label>
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="text-[14px] text-fg-secondary">
              매월
            </span>
            <div className="relative w-28">
              <select
                id={startDayId}
                value={startDay}
                onChange={(event) => setStartDay(Number(event.target.value))}
                aria-describedby={previewId}
                disabled={isBusy}
                className={`${inputClassName} appearance-none pr-9 tabular-nums`}
              >
                {START_DAY_OPTIONS.map((day) => (
                  <option key={day} value={day}>
                    {day}일
                  </option>
                ))}
              </select>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-fg-muted"
              >
                <path d="M4 6l4 4 4-4" />
              </svg>
            </div>
          </div>
          <p
            id={previewId}
            aria-live="polite"
            className="text-[12px] text-fg-muted tabular-nums"
          >
            {formatMonthShort(month)} 기준:{" "}
            <span className="text-fg-secondary">
              {formatPeriod(previewPeriod)}
            </span>
          </p>
        </div>

        {(budget.amount !== null || canFollowPrevious) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3">
            {budget.amount !== null && (
              <button
                type="button"
                onClick={() =>
                  run(() => saveMutation.mutateAsync({ month, amount: null }))
                }
                disabled={isBusy}
                className={textActionClassName}
              >
                {isClearing ? "해제 중…" : "예산 해제"}
              </button>
            )}
            {canFollowPrevious && (
              <button
                type="button"
                onClick={() => run(() => removeMutation.mutateAsync(month))}
                disabled={isBusy}
                className={textActionClassName}
              >
                {removeMutation.isPending
                  ? "되돌리는 중…"
                  : "이전 달 예산 따르기"}
              </button>
            )}
          </div>
        )}
      </div>

      <div
        data-drawer-footer
        className="shrink-0 border-t border-line bg-canvas px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:px-6 lg:py-4"
      >
        <p
          role="alert"
          className={`${fieldErrorClassName} mb-3 whitespace-pre-line empty:hidden`}
        >
          {submitError ? submitError.message : ""}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDone}
            disabled={isBusy}
            className={`${secondaryButtonClassName} ml-auto h-11 flex-1 lg:h-10 lg:flex-none`}
          >
            취소
          </button>
          <button
            type="submit"
            disabled={isBusy}
            className={`${primaryButtonClassName} h-11 min-w-[5.5rem] flex-1 lg:h-10 lg:flex-none`}
          >
            {changesMutation.isPending ? "저장 중…" : "저장"}
          </button>
        </div>
      </div>
    </form>
  );
}
