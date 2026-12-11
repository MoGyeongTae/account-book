"use client";

import { type ReactNode, useState } from "react";
import {
  type BudgetProgress,
  type BudgetStatus,
  evaluateBudget,
} from "../../_features/budgets/pace";
import type { BudgetPeriod } from "../../_features/budgets/period";
import { useMonthBudget } from "../../_features/budgets/queries";
import type { Budget } from "../../_features/budgets/types";
import { formatMonthShort } from "../../_lib/date";
import { formatWon } from "../../_lib/format";
import BudgetDialog from "./BudgetDialog";

const STATUS_LABEL: Record<BudgetStatus, string> = {
  ok: "여유",
  fast: "빠름",
  over: "초과",
  achieved: "예산 달성",
};

const STATUS_TEXT_CLASS: Record<BudgetStatus, string> = {
  ok: "text-fg-secondary",
  fast: "text-caution",
  over: "text-expense",
  achieved: "text-fg-secondary",
};

const BAR_FILL_CLASS: Record<BudgetStatus, string> = {
  ok: "bg-stack-1",
  fast: "bg-caution",
  over: "bg-expense",
  achieved: "bg-stack-1",
};

/** 아래(모바일·태블릿)는 요약 밑 한 줄, lg 이상은 요약 오른쪽. */
const containerClassName =
  "flex min-h-12 items-center border-t border-line px-4 py-2 md:px-6 lg:min-h-0 lg:max-w-[380px] lg:min-w-0 lg:flex-1 lg:justify-end lg:border-t-0 lg:p-0";

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-3 shrink-0 text-fg-muted transition-colors duration-[180ms] group-hover:text-fg motion-reduce:transition-none"
      aria-hidden="true"
    >
      <path d="M10.5 3.5l2 2L6 12H4v-2l6.5-6.5z" />
    </svg>
  );
}

function Dot() {
  return (
    <span aria-hidden="true" className="text-fg-muted">
      ·
    </span>
  );
}

/** 사용률 막대. 진행 중인 기간은 오늘 경과율 자리에 1px 눈금을 그린다. */
function ProgressBar({ progress }: { progress: BudgetProgress }) {
  const fill = progress.status ? BAR_FILL_CLASS[progress.status] : "bg-stack-1";
  return (
    <div aria-hidden="true" className="relative mt-2 h-1 w-full">
      <div className="absolute inset-0 overflow-hidden rounded-full bg-line">
        <div
          className={`h-full rounded-full transition-[width,background-color] duration-200 ease-out motion-reduce:transition-none ${fill}`}
          style={{ width: `${Math.min(progress.usage, 1) * 100}%` }}
        />
      </div>
      {progress.timing === "current" && (
        <span
          className="absolute -top-[3px] h-2.5 w-px -translate-x-1/2 bg-fg/70"
          style={{ left: `${progress.elapsed * 100}%` }}
        />
      )}
    </div>
  );
}

function describeForScreenReader(
  budget: Budget & { amount: number },
  progress: BudgetProgress | null,
) {
  const parts = [`예산 ${formatWon(budget.amount)}`];
  if (budget.isInherited && budget.sourceMonth) {
    parts.push(`${formatMonthShort(budget.sourceMonth, budget.month)} 기준`);
  }
  if (progress && progress.timing !== "future") {
    parts.push(`${progress.percent}% 사용`);
    if (progress.remaining < 0) {
      parts.push(`${formatWon(-progress.remaining)} 초과`);
    } else if (progress.timing === "current") {
      parts.push(`${formatWon(progress.remaining)} 남음`);
    }
    if (progress.status && progress.status !== "over") {
      parts.push(STATUS_LABEL[progress.status]);
    }
  }
  return `${parts.join(", ")}. 예산 수정`;
}

function BudgetSummary({
  budget,
  progress,
}: {
  budget: Budget & { amount: number };
  progress: BudgetProgress | null;
}) {
  const over = progress !== null && progress.remaining < 0;

  return (
    <span className="flex w-full flex-col">
      <span className="flex flex-wrap items-baseline justify-between gap-x-3 text-[12px] leading-5 whitespace-nowrap md:text-[13px]">
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className="shrink-0 text-fg-muted">예산</span>
          <span className="truncate font-semibold text-fg tabular-nums">
            {formatWon(budget.amount)}
          </span>
          {budget.isInherited && budget.sourceMonth && (
            <span className="shrink-0 text-fg-muted">
              {formatMonthShort(budget.sourceMonth, budget.month)} 기준
            </span>
          )}
          <span className="self-center">
            <PencilIcon />
          </span>
        </span>

        {progress && progress.timing === "future" && (
          <span className="ml-auto shrink-0 text-fg-secondary">수정</span>
        )}
        {progress && progress.timing !== "future" && (
          <span className="ml-auto flex shrink-0 items-baseline gap-1.5 tabular-nums">
            <span className="font-semibold text-fg">{progress.percent}%</span>
            <Dot />
            {over ? (
              <span className="text-expense">
                {formatWon(-progress.remaining)} 초과
              </span>
            ) : progress.timing === "current" ? (
              <>
                <span className="text-fg-secondary">
                  {formatWon(progress.remaining)} 남음
                </span>
                {progress.status && (
                  <>
                    <Dot />
                    <span className={STATUS_TEXT_CLASS[progress.status]}>
                      {STATUS_LABEL[progress.status]}
                    </span>
                  </>
                )}
              </>
            ) : (
              <span className="text-fg-secondary">예산 달성</span>
            )}
          </span>
        )}
      </span>
      {progress && progress.timing !== "future" && (
        <ProgressBar progress={progress} />
      )}
    </span>
  );
}

export default function MonthBudget({
  month,
  today,
  period,
  spent,
}: {
  month: string;
  today: string;
  /** 예산 월 기간. 경과율과 지난/이번/다음 판단에 쓴다. */
  period: BudgetPeriod;
  /** 그 기간 지출 합계. undefined면 불러오는 중 */
  spent: number | undefined;
}) {
  const budgetQuery = useMonthBudget(month);
  const budget = budgetQuery.data;
  const [dialog, setDialog] = useState({ isOpen: false, session: 0 });

  const open = () =>
    setDialog((prev) => ({ isOpen: true, session: prev.session + 1 }));
  const close = () => setDialog((prev) => ({ ...prev, isOpen: false }));

  let content: ReactNode;
  if (budgetQuery.isError && !budget) {
    content = (
      <p className="flex items-center gap-2 text-[12px] text-fg-muted md:text-[13px]">
        예산을 불러오지 못했어요.
        <button
          type="button"
          onClick={() => budgetQuery.refetch()}
          className="font-medium text-fg-secondary underline underline-offset-4 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
        >
          다시 시도
        </button>
      </p>
    );
  } else if (!budget || (budget.amount !== null && spent === undefined)) {
    content = (
      <span className="flex w-full flex-col gap-2 lg:max-w-[380px]">
        <span className="h-3.5 w-40 animate-pulse rounded bg-surface-hover motion-reduce:animate-none" />
        <span className="h-1 w-full rounded-full bg-surface-hover" />
        <span className="sr-only">예산 불러오는 중</span>
      </span>
    );
  } else if (budget.amount === null) {
    content = (
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        className="-mx-2 inline-flex h-8 items-center gap-1 rounded-md px-2 text-[13px] font-medium text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none"
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="size-3.5"
          aria-hidden="true"
        >
          <path d="M8 3.5v9M3.5 8h9" />
        </svg>
        예산 설정
      </button>
    );
  } else {
    const setBudget = { ...budget, amount: budget.amount };
    const progress =
      spent === undefined
        ? null
        : evaluateBudget({ spent, budget: budget.amount, period, today });
    content = (
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-label={describeForScreenReader(setBudget, progress)}
        className="group -mx-2 flex w-[calc(100%+1rem)] rounded-md px-2 py-1 text-left transition-colors duration-[180ms] hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none"
      >
        <BudgetSummary budget={setBudget} progress={progress} />
      </button>
    );
  }

  return (
    <div className={containerClassName}>
      {content}
      <BudgetDialog
        isOpen={dialog.isOpen}
        session={dialog.session}
        budget={budget}
        onClose={close}
      />
    </div>
  );
}
