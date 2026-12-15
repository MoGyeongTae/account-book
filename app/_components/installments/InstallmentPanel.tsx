"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import {
  categoryDotClassName,
  expenseCategoryColor,
} from "../../_constants/categoryColors";
import { expenseCategoryLabel } from "../../_constants/categories";
import {
  usePrepayInstallment,
  useRemoveInstallment,
} from "../../_features/installments/queries";
import { formatDotDate } from "../../_features/installments/schedule";
import type {
  InstallmentList,
  InstallmentPlan,
} from "../../_features/installments/types";
import { formatMonthShort, getToday, toMonthKey } from "../../_lib/date";
import { formatNumber, formatWon } from "../../_lib/format";
import {
  useAppStore,
  useRecurringDrawer,
  useTransactionDrawer,
} from "../../_stores";
import { LoadingLabel, Skeleton } from "../ui/Skeleton";
import {
  fieldErrorClassName,
  inputClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "../ui/styles";

/*
 * 정기 · 할부 시트의 '할부' 탭.
 * 요약 한 줄 → 앞으로 6개월 타임라인 → 진행 중 목록(선결제·삭제 인라인) → 완료된 할부(접힘) → '+ 새 할부 등록'.
 */

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const textActionClassName =
  "inline-flex h-9 items-center rounded-md px-2 text-[13px] font-medium transition-colors duration-[180ms] hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-50 motion-reduce:transition-none lg:h-7";

const dangerButtonClassName =
  "inline-flex h-10 items-center justify-center rounded-lg bg-danger px-4 text-[14px] font-semibold text-canvas transition-opacity duration-[180ms] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:opacity-50 motion-reduce:transition-none lg:h-8 lg:px-3 lg:text-[13px]";

const smallSecondaryClassName = `${secondaryButtonClassName} h-10 lg:h-8 lg:px-3 lg:text-[13px]`;

function planName(plan: InstallmentPlan) {
  return plan.memo || expenseCategoryLabel[plan.category];
}

/** -1,234원 (지출 금액, ASCII 마이너스) */
function minusWon(value: number) {
  return value === 0 ? formatWon(0) : `-${formatWon(value)}`;
}

function CategoryMeta({
  plan,
  children,
}: {
  plan: InstallmentPlan;
  children: React.ReactNode;
}) {
  return (
    <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[12px] text-fg-muted tabular-nums">
      <span
        aria-hidden="true"
        className={`${categoryDotClassName} ${expenseCategoryColor[plan.category].bgClass}`}
      />
      <span className="truncate">
        {expenseCategoryLabel[plan.category]} · {children}
      </span>
    </p>
  );
}

// ── 타임라인 ──
function burdenNote(timeline: InstallmentList["timeline"]) {
  const first = timeline[0]?.amount ?? 0;
  if (timeline.every((item) => item.amount === 0))
    return "앞으로 6개월 동안 낼 할부가 없어요.";
  const drop = timeline.find((item) => item.amount < first);
  if (drop)
    return `${formatMonthShort(drop.month, timeline[0].month)}부터 월 할부 부담이 ${formatWon(first - drop.amount)} 줄어요.`;
  return "앞으로 6개월 동안 월 할부 부담이 비슷해요.";
}

function Timeline({ timeline }: { timeline: InstallmentList["timeline"] }) {
  const max = Math.max(...timeline.map((item) => item.amount), 1);
  const base = timeline[0]?.month;
  return (
    <section
      aria-labelledby="installment-timeline-title"
      className="border-b border-line px-4 py-3.5 lg:px-6"
    >
      <h3
        id="installment-timeline-title"
        className="text-[12px] font-medium text-fg-secondary"
      >
        앞으로 6개월
      </h3>
      <ol className="mt-2.5 grid grid-cols-6 gap-2">
        {timeline.map((item, index) => (
          <li key={item.month} className="flex min-w-0 flex-col items-center">
            <span className="sr-only">
              {formatMonthShort(item.month, base)} {formatWon(item.amount)}
            </span>
            <span
              aria-hidden="true"
              className="flex h-12 w-full items-end justify-center"
              title={`${formatMonthShort(item.month, base)} ${formatWon(item.amount)}`}
            >
              <span
                className={`block w-full max-w-7 rounded-t-[3px] ${
                  index === 0 ? "bg-chart-expense" : "bg-chart-expense/35"
                }`}
                style={{
                  height:
                    item.amount > 0
                      ? `${Math.max((item.amount / max) * 100, 6)}%`
                      : "1px",
                }}
              />
            </span>
            <span
              aria-hidden="true"
              className={`mt-1.5 text-[11px] whitespace-nowrap tabular-nums ${
                index === 0 ? "font-semibold text-fg" : "text-fg-muted"
              }`}
            >
              {Number(item.month.slice(5, 7))}월
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[12px] text-fg-muted tabular-nums">
        {burdenNote(timeline)}
      </p>
    </section>
  );
}

// ── 선결제 패널 ──
type PrepayChoice = "one" | "custom" | "all";

function PrepayPanel({
  plan,
  onClose,
}: {
  plan: InstallmentPlan;
  onClose: () => void;
}) {
  const id = useId();
  const unpaid = plan.unpaidInstallments;
  const remaining = unpaid.length;
  const [choice, setChoice] = useState<PrepayChoice>(
    remaining === 1 ? "all" : "one",
  );
  const [customDigits, setCustomDigits] = useState(
    String(Math.min(2, remaining)),
  );
  const [date, setDate] = useState(getToday);
  const mutation = usePrepayInstallment();

  const customCount = Number(customDigits);
  const isCustomValid =
    Number.isInteger(customCount) &&
    customCount >= 1 &&
    customCount <= remaining;
  const count =
    choice === "one" ? 1 : choice === "all" ? remaining : customCount;
  const isValid =
    (choice !== "custom" || isCustomValid) && DATE_PATTERN.test(date);
  const selected = isValid ? unpaid.slice(0, count) : [];
  const total = selected.reduce((sum, item) => sum + item.amount, 0);
  const rangeLabel =
    selected.length === 0
      ? ""
      : selected.length === 1
        ? `${selected[0].index}회차`
        : `${selected[0].index}~${selected[selected.length - 1].index}회차`;

  const options: { value: PrepayChoice; label: string }[] =
    remaining === 1
      ? [{ value: "all", label: "남은 전체" }]
      : remaining === 2
        ? [
            { value: "one", label: "1회차만" },
            { value: "all", label: "남은 전체" },
          ]
        : [
            { value: "one", label: "1회차만" },
            { value: "custom", label: "N회차" },
            { value: "all", label: "남은 전체" },
          ];

  const submit = () => {
    if (!isValid || mutation.isPending) return;
    mutation.mutate(
      { id: plan.id, input: { count, date } },
      { onSuccess: onClose },
    );
  };

  return (
    <div
      role="group"
      aria-label={`${planName(plan)} 선결제`}
      className="mt-3 flex flex-col gap-3 border-t border-line-subtle pt-3"
    >
      <fieldset disabled={mutation.isPending} className="min-w-0">
        <legend className="mb-2 text-[12px] font-medium text-fg-secondary">
          선결제할 회차 (남은 {remaining}회)
        </legend>
        <div className="flex flex-wrap items-center gap-2">
          {options.map((option) => (
            <label
              key={option.value}
              className="inline-flex h-9 cursor-pointer items-center rounded-full border border-line px-3 text-[13px] font-medium text-fg-secondary transition-[background-color,border-color,color] duration-[180ms] select-none hover:bg-surface-hover hover:text-fg has-checked:border-cta has-checked:bg-cta has-checked:text-cta-fg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg motion-reduce:transition-none lg:h-8"
            >
              <input
                type="radio"
                name={`${id}-choice`}
                value={option.value}
                checked={choice === option.value}
                onChange={() => setChoice(option.value)}
                data-autofocus={option.value === options[0].value || undefined}
                className="sr-only"
              />
              {option.label}
            </label>
          ))}
          {choice === "custom" && (
            <span className="flex items-center gap-1.5 text-[13px] text-fg-muted">
              <label htmlFor={`${id}-count`} className="sr-only">
                선결제할 회차 수
              </label>
              <span className="w-14 shrink-0">
                <input
                  id={`${id}-count`}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={customDigits}
                  onChange={(event) =>
                    setCustomDigits(
                      event.target.value.replace(/\D/g, "").slice(0, 2),
                    )
                  }
                  aria-invalid={!isCustomValid || undefined}
                  className={`${inputClassName} h-9 text-right tabular-nums lg:h-8`}
                />
              </span>
              <span className="whitespace-nowrap tabular-nums">
                회차 (1~{remaining})
              </span>
            </span>
          )}
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <label
          htmlFor={`${id}-date`}
          className="shrink-0 text-[12px] font-medium text-fg-secondary"
        >
          결제일
        </label>
        <input
          id={`${id}-date`}
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          disabled={mutation.isPending}
          aria-invalid={!DATE_PATTERN.test(date) || undefined}
          className={`${inputClassName} h-9 flex-1 tabular-nums scheme-light lg:h-8 dark:scheme-dark`}
        />
      </div>

      <p
        aria-live="polite"
        className="flex items-baseline justify-between gap-3 text-[13px] text-fg-secondary tabular-nums"
      >
        <span>
          {isValid ? `${rangeLabel} 선결제` : "회차 수를 확인해 주세요."}
        </span>
        <span className="font-semibold text-expense">
          {isValid ? minusWon(total) : "–"}
        </span>
      </p>

      {mutation.error && (
        <p role="alert" className={fieldErrorClassName}>
          {mutation.error.message}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={mutation.isPending}
          className={smallSecondaryClassName}
        >
          취소
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={!isValid || mutation.isPending}
          className={`${primaryButtonClassName} h-10 lg:h-8 lg:px-3 lg:text-[13px]`}
        >
          {mutation.isPending ? "선결제 중…" : "선결제 확정"}
        </button>
      </div>
    </div>
  );
}

// ── 삭제 확인 ──
function DeleteConfirm({
  plan,
  onClose,
}: {
  plan: InstallmentPlan;
  onClose: () => void;
}) {
  const mutation = useRemoveInstallment();
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    confirmRef.current?.focus();
  }, []);

  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-line-subtle pt-3">
      <p className="text-[13px] leading-5 text-fg-secondary">
        <span className="font-medium text-fg">‘{planName(plan)}’</span> 할부를
        삭제할까요?
        <br />
        <span className="text-fg-muted">
          이미 낸 회차를 포함해 {plan.totalMonths}개월 할부의 모든 회차 내역이
          함께 삭제돼요. 캘린더·통계·예산에서도 빠져요.
        </span>
      </p>
      {mutation.error && (
        <p role="alert" className={fieldErrorClassName}>
          {mutation.error.message}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={mutation.isPending}
          className={smallSecondaryClassName}
        >
          취소
        </button>
        <button
          type="button"
          ref={confirmRef}
          onClick={() => mutation.mutate(plan.id)}
          disabled={mutation.isPending}
          className={dangerButtonClassName}
        >
          {mutation.isPending ? "삭제 중…" : "할부 전체 삭제"}
        </button>
      </div>
    </div>
  );
}

// ── 행 ──
type RowPanel = "prepay" | "delete" | null;

function ActivePlanRow({
  plan,
  today,
}: {
  plan: InstallmentPlan;
  today: string;
}) {
  const [panel, setPanel] = useState<RowPanel>(null);
  const name = planName(plan);
  const monthly = plan.nextPayment?.amount ?? 0;
  const progress = plan.totalMonths > 0 ? plan.paidCount / plan.totalMonths : 0;
  const day = Number(plan.startDate.slice(8, 10));
  const endMonth = plan.endDate ? toMonthKey(plan.endDate) : null;

  return (
    <li className="border-b border-line-subtle py-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-fg">{name}</p>
          <CategoryMeta plan={plan}>
            매월 {day}일
            {endMonth &&
              ` · ${formatMonthShort(endMonth, toMonthKey(today))}까지`}
          </CategoryMeta>
        </div>
        <div className="shrink-0 text-right tabular-nums">
          <p className="text-sm font-medium text-expense">
            {minusWon(monthly)}
            <span className="text-[12px] font-normal text-fg-muted">/월</span>
          </p>
          <p className="mt-0.5 text-[12px] text-fg-muted">
            잔액 {formatWon(plan.remainingAmount)}
          </p>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={`${name} 진행`}
        aria-valuemin={0}
        aria-valuemax={plan.totalMonths}
        aria-valuenow={plan.paidCount}
        className="mt-2.5 h-1 overflow-hidden rounded-full bg-line"
      >
        <span
          className="block h-full rounded-full bg-fg transition-[width] duration-[180ms] motion-reduce:transition-none"
          style={{ width: `${Math.min(progress, 1) * 100}%` }}
        />
      </div>

      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-[12px] text-fg-muted tabular-nums">
          {plan.paidCount}/{plan.totalMonths}회차 · {plan.remainingCount}개월
          남음
        </p>
        <span className="-mr-2 flex shrink-0 items-center">
          <button
            type="button"
            onClick={() => setPanel(panel === "prepay" ? null : "prepay")}
            aria-expanded={panel === "prepay"}
            className={`${textActionClassName} text-fg-secondary hover:text-fg`}
          >
            선결제
          </button>
          <span aria-hidden="true" className="text-[12px] text-fg-muted">
            ·
          </span>
          <button
            type="button"
            onClick={() => setPanel(panel === "delete" ? null : "delete")}
            aria-expanded={panel === "delete"}
            className={`${textActionClassName} text-danger`}
          >
            삭제
          </button>
        </span>
      </div>

      {panel === "prepay" && (
        <PrepayPanel plan={plan} onClose={() => setPanel(null)} />
      )}
      {panel === "delete" && (
        <DeleteConfirm plan={plan} onClose={() => setPanel(null)} />
      )}
    </li>
  );
}

function CompletedPlanRow({ plan }: { plan: InstallmentPlan }) {
  const [confirming, setConfirming] = useState(false);
  const name = planName(plan);
  return (
    <li className="border-b border-line-subtle py-2.5">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1 opacity-80">
          <p className="truncate text-sm text-fg">
            {name}
            <span className="ml-1.5 text-[12px] text-fg-muted">
              {plan.status === "settled" ? "선결제 완료" : "만기 완료"}
            </span>
          </p>
          <CategoryMeta plan={plan}>
            {plan.status === "settled" && plan.endDate
              ? `${formatDotDate(plan.endDate)} 완납`
              : `${formatDotDate(plan.startDate)}${plan.endDate ? ` ~ ${formatDotDate(plan.endDate)}` : ""}`}{" "}
            · {plan.totalMonths}개월
          </CategoryMeta>
        </div>
        <span className="shrink-0 text-sm font-medium text-fg-secondary tabular-nums">
          {minusWon(plan.totalAmount)}
        </span>
        <button
          type="button"
          onClick={() => setConfirming((value) => !value)}
          aria-expanded={confirming}
          aria-label={`${name} 삭제`}
          className={`${textActionClassName} -mr-2 text-fg-muted hover:text-danger`}
        >
          삭제
        </button>
      </div>
      {confirming && (
        <DeleteConfirm plan={plan} onClose={() => setConfirming(false)} />
      )}
    </li>
  );
}

/** 할부 행 3줄 자리 */
function InstallmentListSkeleton() {
  return (
    <div>
      <ul>
        {[0, 1, 2].map((key) => (
          <li
            key={key}
            className="flex flex-col gap-2 border-b border-line-subtle py-3.5"
          >
            <span className="flex items-center gap-3">
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-40" />
              </span>
              <Skeleton className="h-4 w-20" />
            </span>
            <Skeleton className="h-1 w-full rounded-full" />
          </li>
        ))}
      </ul>
      <LoadingLabel />
    </div>
  );
}

export default function InstallmentPanel({
  query,
}: {
  query: UseQueryResult<InstallmentList>;
}) {
  const data = query.data;
  const [showCompleted, setShowCompleted] = useState(false);
  const closeDrawer = useRecurringDrawer((state) => state.close);
  const openCreate = useTransactionDrawer((state) => state.openCreate);
  const selectedDate = useAppStore((state) => state.selectedDate);

  const startCreate = () => {
    closeDrawer();
    openCreate(selectedDate ?? getToday(), "installment");
  };

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {query.isPending ? (
          <>
            <div className="flex items-center gap-2 border-b border-line px-4 py-3.5 lg:px-6">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-36" />
            </div>
            <div className="flex h-[7.75rem] items-end gap-2 border-b border-line px-4 py-3.5 lg:px-6">
              {["h-10", "h-10", "h-8", "h-8", "h-6", "h-6"].map(
                (height, index) => (
                  <Skeleton key={index} className={`flex-1 ${height}`} />
                ),
              )}
            </div>
          </>
        ) : data ? (
          <>
            <p className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 border-b border-line px-4 py-3 text-[13px] text-fg-secondary tabular-nums lg:px-6">
              <span>이번 달 할부</span>
              <span className="font-semibold text-expense">
                {minusWon(data.summary.thisMonthTotal)}
              </span>
              <span aria-hidden="true" className="mx-0.5 text-fg-muted">
                ·
              </span>
              <span>남은 총 잔액</span>
              <span className="font-semibold text-fg">
                {formatWon(data.summary.totalRemainingAmount)}
              </span>
            </p>
            <Timeline timeline={data.timeline} />
          </>
        ) : null}

        <div className="px-4 lg:px-6">
          {query.isPending ? (
            <InstallmentListSkeleton />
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
          ) : !data || data.active.length === 0 ? (
            <p className="py-6 text-[13px] leading-5 text-fg-muted">
              진행 중인 할부가 없어요.
              <br />
              노트북, 가전처럼 여러 달에 나눠 내는 지출을 등록하면 회차마다
              달력에 보여요.
            </p>
          ) : (
            <ul>
              {data.active.map((plan) => (
                <ActivePlanRow key={plan.id} plan={plan} today={data.today} />
              ))}
            </ul>
          )}

          {data && data.completed.length > 0 && (
            <div className="pb-2">
              <button
                type="button"
                onClick={() => setShowCompleted((value) => !value)}
                aria-expanded={showCompleted}
                aria-controls="installments-completed"
                className="-mx-2 mt-1 flex h-11 w-[calc(100%+1rem)] items-center justify-between rounded-md px-2 text-[13px] font-medium text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none lg:h-9"
              >
                <span className="tabular-nums">
                  완료된 할부 {formatNumber(data.completed.length)}개
                </span>
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className={`size-3.5 transition-transform duration-[180ms] motion-reduce:transition-none ${showCompleted ? "rotate-180" : ""}`}
                >
                  <path d="M4 6l4 4 4-4" />
                </svg>
              </button>
              {showCompleted && (
                <ul
                  id="installments-completed"
                  className="border-t border-line-subtle"
                >
                  {data.completed.map((plan) => (
                    <CompletedPlanRow key={plan.id} plan={plan} />
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-line bg-canvas px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:px-6 lg:py-4">
        <button
          type="button"
          onClick={startCreate}
          className={`${primaryButtonClassName} h-11 w-full lg:h-10`}
        >
          <span aria-hidden="true">+</span> 새 할부 등록
        </button>
      </div>
    </>
  );
}
