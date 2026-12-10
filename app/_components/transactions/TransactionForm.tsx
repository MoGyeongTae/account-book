"use client";

import { type FormEvent, useId, useState } from "react";
import {
  ExpenseCategory,
  IncomeCategory,
  expenseCategoryLabel,
  incomeCategoryLabel,
} from "../../_constants/categories";
import {
  useCreateTransaction,
  useRemoveTransaction,
  useUpdateTransaction,
} from "../../_features/transactions/queries";
import type {
  Transaction,
  TransactionInput,
  TransactionType,
} from "../../_features/transactions/types";
import { formatNumber } from "../../_lib/format";
import SegmentedControl from "../ui/SegmentedControl";
import {
  fieldErrorClassName,
  fieldLabelClassName,
  inputClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "../ui/styles";

const TYPE_OPTIONS = [
  { value: "expense", label: "지출" },
  { value: "income", label: "수입" },
] as const;

const CATEGORY_OPTIONS: Record<
  TransactionType,
  { value: string; label: string }[]
> = {
  expense: Object.entries(expenseCategoryLabel).map(([value, label]) => ({
    value,
    label,
  })),
  income: Object.entries(incomeCategoryLabel).map(([value, label]) => ({
    value,
    label,
  })),
};

const DEFAULT_CATEGORY: Record<TransactionType, string> = {
  expense: ExpenseCategory.FOOD,
  income: IncomeCategory.SALARY,
};

/** 서버 CHECK 제약(1 ~ 1,000,000,000)과 같은 금액 범위. */
const MIN_AMOUNT = 1;
const MAX_AMOUNT = 1_000_000_000;
/** 입력 자릿수 상한. 10억은 10자리라서 그보다 긴 입력은 받지 않는다. */
const MAX_AMOUNT_DIGITS = String(MAX_AMOUNT).length;
const MEMO_MAX_LENGTH = 40;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

type FieldErrors = Partial<Record<"amount" | "date", string>>;

export type TransactionFormProps =
  | { mode: "create"; date: string; onDone: (saved?: Transaction) => void }
  | {
      mode: "edit";
      transaction: Transaction;
      onDone: (saved?: Transaction) => void;
    };

function toInput(
  type: TransactionType,
  category: string,
  values: { date: string; amount: number; memo: string },
): TransactionInput {
  return type === "income"
    ? { type, category: category as IncomeCategory, ...values }
    : { type, category: category as ExpenseCategory, ...values };
}

export default function TransactionForm(props: TransactionFormProps) {
  const initial = props.mode === "edit" ? props.transaction : null;
  const formId = useId();

  const [type, setType] = useState<TransactionType>(initial?.type ?? "expense");
  const [category, setCategory] = useState<string>(
    initial?.category ?? DEFAULT_CATEGORY.expense,
  );
  const [date, setDate] = useState(
    initial?.date ?? (props.mode === "create" ? props.date : ""),
  );
  const [amountDigits, setAmountDigits] = useState(
    initial ? String(initial.amount) : "",
  );
  const [memo, setMemo] = useState(initial?.memo ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const removeMutation = useRemoveTransaction();
  const activeMutation =
    props.mode === "create" ? createMutation : updateMutation;
  const isBusy = activeMutation.isPending || removeMutation.isPending;
  const submitError = activeMutation.error ?? removeMutation.error;

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    // 유형이 바뀌면 그 유형의 카테고리 목록으로 바꾼다. 원래 값으로 돌아오면 복원.
    setCategory(
      initial && initial.type === next
        ? initial.category
        : DEFAULT_CATEGORY[next],
    );
  };

  const handleAmountChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    setAmountDigits(digits.slice(0, MAX_AMOUNT_DIGITS));
    if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    const amount = Number(amountDigits);
    if (amountDigits === "") next.amount = "금액을 입력해 주세요.";
    else if (!Number.isFinite(amount) || amount < MIN_AMOUNT)
      next.amount = "0원보다 큰 금액을 입력해 주세요.";
    else if (amount > MAX_AMOUNT)
      next.amount = `금액은 ${formatNumber(MAX_AMOUNT)}원 이하로 입력해 주세요.`;
    if (!DATE_PATTERN.test(date)) next.date = "날짜를 선택해 주세요.";
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    if (nextErrors.amount || nextErrors.date) {
      const firstInvalid = nextErrors.amount ? "amount" : "date";
      document.getElementById(`${formId}-${firstInvalid}`)?.focus();
      return;
    }

    const input = toInput(type, category, {
      date,
      amount: Number(amountDigits),
      memo: memo.trim(),
    });

    try {
      const saved =
        props.mode === "create"
          ? await createMutation.mutateAsync(input)
          : await updateMutation.mutateAsync({
              id: props.transaction.id,
              input,
            });
      props.onDone(saved);
    } catch {
      // 에러 메시지는 submitError로 표시한다.
    }
  };

  const handleRemove = async () => {
    if (props.mode !== "edit") return;
    try {
      await removeMutation.mutateAsync(props.transaction.id);
      props.onDone();
    } catch {
      // 에러 메시지는 submitError로 표시한다.
    }
  };

  const amountErrorId = `${formId}-amount-error`;
  const amountHintId = `${formId}-amount-hint`;
  const dateErrorId = `${formId}-date-error`;

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col"
      aria-busy={isBusy}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-4 py-5 lg:px-6">
        <SegmentedControl
          name={`${formId}-type`}
          legend="유형"
          value={type}
          options={TYPE_OPTIONS}
          onChange={handleTypeChange}
          disabled={isBusy}
        />

        <div className="flex flex-col gap-2">
          <label htmlFor={`${formId}-amount`} className={fieldLabelClassName}>
            금액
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
              aria-invalid={errors.amount ? true : undefined}
              aria-describedby={errors.amount ? amountErrorId : amountHintId}
              disabled={isBusy}
              className={`${inputClassName} h-12 pr-10 text-right text-[20px] font-semibold lg:text-[20px] tracking-tight tabular-nums ${
                type === "income" ? "text-income" : ""
              }`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[15px] font-medium text-fg-muted"
            >
              원
            </span>
          </div>
          {errors.amount ? (
            <p id={amountErrorId} className={fieldErrorClassName}>
              {errors.amount}
            </p>
          ) : (
            <p id={amountHintId} className="text-[12px] text-fg-muted">
              1원부터 10억 원까지 입력할 수 있어요.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={`${formId}-date`} className={fieldLabelClassName}>
            날짜
          </label>
          <input
            id={`${formId}-date`}
            type="date"
            required
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              if (errors.date)
                setErrors((prev) => ({ ...prev, date: undefined }));
            }}
            aria-invalid={errors.date ? true : undefined}
            aria-describedby={errors.date ? dateErrorId : undefined}
            disabled={isBusy}
            className={`${inputClassName} tabular-nums scheme-light dark:scheme-dark`}
          />
          {errors.date && (
            <p id={dateErrorId} className={fieldErrorClassName}>
              {errors.date}
            </p>
          )}
        </div>

        <fieldset disabled={isBusy} className="flex min-w-0 flex-col gap-2">
          <legend className={`${fieldLabelClassName} mb-2`}>카테고리</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_OPTIONS[type].map((option) => (
              <label
                key={option.value}
                className="inline-flex h-9 cursor-pointer items-center rounded-full lg:h-8 border border-line px-3.5 text-[13px] font-medium text-fg-secondary transition-[background-color,border-color,color] duration-[180ms] select-none hover:bg-surface-hover hover:text-fg has-checked:border-cta has-checked:bg-cta has-checked:text-cta-fg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg motion-reduce:transition-none"
              >
                <input
                  type="radio"
                  name={`${formId}-category`}
                  value={option.value}
                  checked={category === option.value}
                  onChange={() => setCategory(option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor={`${formId}-memo`} className={fieldLabelClassName}>
            메모 <span className="font-normal text-fg-muted">(선택)</span>
          </label>
          <input
            id={`${formId}-memo`}
            type="text"
            autoComplete="off"
            maxLength={MEMO_MAX_LENGTH}
            placeholder={
              type === "income" ? "예: 12월 급여" : "예: 점심 김치찌개"
            }
            value={memo}
            onChange={(event) => setMemo(event.target.value)}
            disabled={isBusy}
            className={inputClassName}
          />
        </div>
      </div>

      {/* 하단 버튼은 시트 안에서 고정. 모바일은 홈 인디케이터 영역만큼 띄운다. */}
      <div className="shrink-0 border-t border-line bg-canvas px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:px-6 lg:py-4">
        <p
          role="alert"
          className={`${fieldErrorClassName} mb-3 whitespace-pre-line empty:hidden`}
        >
          {submitError ? submitError.message : ""}
        </p>

        {confirmingDelete && props.mode === "edit" ? (
          <div className="flex items-center gap-2">
            <p className="flex-1 text-[13px] text-fg-secondary">
              이 내역을 삭제할까요?
            </p>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              disabled={isBusy}
              className={`${secondaryButtonClassName} h-11 lg:h-10`}
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleRemove}
              disabled={isBusy}
              className="inline-flex h-11 items-center justify-center rounded-lg bg-danger lg:h-10 px-4 text-[14px] font-semibold text-canvas transition-opacity duration-[180ms] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:opacity-50 motion-reduce:transition-none"
            >
              {removeMutation.isPending ? "삭제 중…" : "삭제"}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {props.mode === "edit" && (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                disabled={isBusy}
                className="-ml-2 inline-flex h-11 items-center rounded-lg px-2 text-[14px] lg:h-10 font-medium text-danger transition-colors duration-[180ms] hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-danger disabled:opacity-50 motion-reduce:transition-none"
              >
                삭제
              </button>
            )}
            <button
              type="button"
              onClick={() => props.onDone()}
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
              {activeMutation.isPending
                ? "저장 중…"
                : props.mode === "create"
                  ? "추가"
                  : "저장"}
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
