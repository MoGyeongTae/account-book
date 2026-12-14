"use client";

import { type FormEvent, useId, useState } from "react";
import type {
  ExpenseCategory,
  IncomeCategory,
} from "../../_constants/categories";
import { daysInMonth } from "../../_features/recurring/projection";
import {
  useCreateRecurringRule,
  useSaveOccurrence,
  useSkipOccurrence,
} from "../../_features/recurring/queries";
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
import { formatMonthLabel } from "../../_lib/date";
import {
  DayOfMonthField,
  MonthRangeFields,
  type ScheduleErrors,
  validateSchedule,
} from "../recurring/scheduleFields";
import SegmentedControl from "../ui/SegmentedControl";
import { SwitchTrack } from "../ui/Switch";
import {
  fieldErrorClassName,
  fieldLabelClassName,
  inputClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "../ui/styles";
import {
  AmountField,
  CategoryField,
  DEFAULT_CATEGORY,
  MEMO_MAX_LENGTH,
  TYPE_OPTIONS,
  validateAmount,
} from "./fields";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

type FieldErrors = Partial<Record<"amount" | "date", string>> & ScheduleErrors;

/** savedDate: 저장 뒤 캘린더에서 보여 줄 날짜(내역 날짜, 고정 내역은 첫 발생일). */
type Done = (savedDate?: string) => void;

/**
 * create: 새 내역, edit: 직접 만든(또는 저장된) 내역 수정·삭제,
 * occurrence: 정기 내역의 한 달 발생분. 저장은 그 달만 실제 내역으로 저장하고(PUT occurrences),
 * 삭제 대신 그 달을 건너뛴다(DELETE occurrences). 유형은 규칙을 따르고 날짜는 그 달 안에서만 고른다.
 * create에서만 '매월 고정 내역으로 등록'을 켜서 정기 내역(POST /recurring)으로 저장할 수 있다.
 */
export type TransactionFormProps =
  | { mode: "create"; date: string; onDone: Done }
  | { mode: "edit"; transaction: Transaction; onDone: Done }
  | {
      mode: "occurrence";
      transaction: Transaction;
      occurrence: { ruleId: string; month: string };
      onDone: Done;
      /** 규칙 전체를 고치는 정기 내역 편집으로 넘어간다. */
      onEditRule: () => void;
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

/** 반복일이 그 달에 없으면 말일. 고정 내역의 첫 발생일을 구한다. */
function firstOccurrenceDate(startMonth: string, dayOfMonth: number) {
  const day = Math.min(dayOfMonth, daysInMonth(startMonth));
  return `${startMonth}-${String(day).padStart(2, "0")}`;
}

export default function TransactionForm(props: TransactionFormProps) {
  const initial = props.mode === "create" ? null : props.transaction;
  const occurrence = props.mode === "occurrence" ? props.occurrence : null;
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
  // '매월 고정 내역으로 등록'(create 전용). 켜면 날짜 대신 반복일·시작 월·종료 월을 받는다.
  const [isRecurring, setIsRecurring] = useState(false);
  const [dayOfMonth, setDayOfMonth] = useState(1);
  const [startMonth, setStartMonth] = useState("");
  const [endMonth, setEndMonth] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const removeTransactionMutation = useRemoveTransaction();
  const saveOccurrenceMutation = useSaveOccurrence();
  const skipOccurrenceMutation = useSkipOccurrence();
  const createRuleMutation = useCreateRecurringRule();
  const activeMutation =
    props.mode === "create"
      ? isRecurring
        ? createRuleMutation
        : createMutation
      : props.mode === "edit"
        ? updateMutation
        : saveOccurrenceMutation;
  const removeMutation = occurrence
    ? skipOccurrenceMutation
    : removeTransactionMutation;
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

  const handleRecurringToggle = () => {
    const next = !isRecurring;
    // 켤 때마다 지금 고른 날짜로 반복일·시작 월을 채운다(2026-12-15 → 15일, 2026-12).
    if (next && DATE_PATTERN.test(date)) {
      setDayOfMonth(Number(date.slice(8, 10)));
      setStartMonth(date.slice(0, 7));
    }
    setIsRecurring(next);
    setErrors((prev) => ({ amount: prev.amount }));
    createMutation.reset();
    createRuleMutation.reset();
  };

  const clearError = (field: keyof FieldErrors) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleAmountChange = (digits: string) => {
    setAmountDigits(digits);
    if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = { amount: validateAmount(amountDigits) };
    if (isRecurring)
      return { ...next, ...validateSchedule(startMonth, endMonth) };
    if (!DATE_PATTERN.test(date)) next.date = "날짜를 선택해 주세요.";
    else if (occurrence && date.slice(0, 7) !== occurrence.month)
      next.date = `${formatMonthLabel(occurrence.month)} 안의 날짜를 골라 주세요.`;
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalid = (
      ["amount", "date", "startMonth", "endMonth"] as const
    ).find((field) => nextErrors[field]);
    if (firstInvalid) {
      document.getElementById(`${formId}-${firstInvalid}`)?.focus();
      return;
    }

    if (isRecurring) {
      try {
        await createRuleMutation.mutateAsync({
          type,
          category,
          amount: Number(amountDigits),
          memo: memo.trim(),
          dayOfMonth,
          startMonth,
          endMonth: endMonth === "" ? null : endMonth,
        });
        props.onDone(firstOccurrenceDate(startMonth, dayOfMonth));
      } catch {
        // 에러 메시지는 submitError로 표시한다.
      }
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
          : props.mode === "edit"
            ? await updateMutation.mutateAsync({
                id: props.transaction.id,
                input,
              })
            : await saveOccurrenceMutation.mutateAsync({
                ...props.occurrence,
                input: {
                  amount: input.amount,
                  memo: input.memo,
                  date: input.date,
                  category: input.category,
                },
              });
      props.onDone(saved.date);
    } catch {
      // 에러 메시지는 submitError로 표시한다.
    }
  };

  const handleRemove = async () => {
    if (props.mode === "create") return;
    try {
      if (props.mode === "occurrence") {
        await skipOccurrenceMutation.mutateAsync(props.occurrence);
      } else {
        await removeTransactionMutation.mutateAsync(props.transaction.id);
      }
      props.onDone();
    } catch {
      // 에러 메시지는 submitError로 표시한다.
    }
  };

  const dateErrorId = `${formId}-date-error`;
  const dateBounds = occurrence
    ? {
        min: `${occurrence.month}-01`,
        max: `${occurrence.month}-${String(daysInMonth(occurrence.month)).padStart(2, "0")}`,
      }
    : {};

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col"
      aria-busy={isBusy}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-4 py-5 lg:px-6">
        {props.mode === "occurrence" ? (
          // 유형은 규칙을 따르므로 고르지 않는다. 카드 대신 1px 구분선만 둔다.
          <div className="-mt-1 flex items-start justify-between gap-3 border-b border-line-subtle pb-4">
            <p className="text-[13px] leading-5 text-fg-secondary">
              <span className="font-medium text-fg">
                이번 달 내역만 수정됩니다
              </span>
              <br />
              {formatMonthLabel(props.occurrence.month)} 정기{" "}
              {type === "income" ? "수입" : "지출"}이에요. 다른 달은 그대로예요.
            </p>
            <button
              type="button"
              onClick={props.onEditRule}
              disabled={isBusy}
              className="-mr-2 inline-flex h-9 shrink-0 items-center rounded-md px-2 text-[13px] font-medium text-fg-secondary underline-offset-4 transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-50 motion-reduce:transition-none lg:h-8"
            >
              규칙 수정
            </button>
          </div>
        ) : (
          <SegmentedControl
            name={`${formId}-type`}
            legend="유형"
            value={type}
            options={TYPE_OPTIONS}
            onChange={handleTypeChange}
            disabled={isBusy}
          />
        )}

        <AmountField
          id={`${formId}-amount`}
          type={type}
          digits={amountDigits}
          error={errors.amount}
          disabled={isBusy}
          onChange={handleAmountChange}
        />

        {props.mode === "create" && (
          // 카드 없이 1px 구분선 위의 한 줄 스위치. 켜면 아래 날짜가 반복 일정 입력으로 바뀐다.
          <button
            type="button"
            role="switch"
            aria-checked={isRecurring}
            onClick={handleRecurringToggle}
            disabled={isBusy}
            className="-mx-2 -mb-2 flex h-11 items-center justify-between gap-3 rounded-md px-2 text-left text-[14px] font-medium text-fg transition-colors duration-[180ms] hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-50 motion-reduce:transition-none lg:h-10"
          >
            매월 고정 내역으로 등록
            <SwitchTrack checked={isRecurring} />
          </button>
        )}

        {isRecurring ? (
          <>
            <DayOfMonthField
              id={`${formId}-day`}
              label="매월 반복일"
              value={dayOfMonth}
              disabled={isBusy}
              onChange={setDayOfMonth}
              hintOnlyWhenClamped
            />
            <MonthRangeFields
              idPrefix={formId}
              startMonth={startMonth}
              endMonth={endMonth}
              errors={errors}
              disabled={isBusy}
              onStartChange={(month) => {
                setStartMonth(month);
                clearError("startMonth");
              }}
              onEndChange={(month) => {
                setEndMonth(month);
                clearError("endMonth");
              }}
            />
          </>
        ) : (
          <div className="flex flex-col gap-2">
            <label htmlFor={`${formId}-date`} className={fieldLabelClassName}>
              날짜
            </label>
            <input
              id={`${formId}-date`}
              type="date"
              required
              value={date}
              {...dateBounds}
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
        )}

        <CategoryField
          name={`${formId}-category`}
          type={type}
          value={category}
          disabled={isBusy}
          onChange={setCategory}
        />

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

        {confirmingDelete && props.mode !== "create" ? (
          <div className="flex items-center gap-2">
            <p className="flex-1 text-[13px] text-fg-secondary">
              {occurrence ? "이번 달만 건너뛸까요?" : "이 내역을 삭제할까요?"}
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
              {occurrence
                ? removeMutation.isPending
                  ? "건너뛰는 중…"
                  : "건너뛰기"
                : removeMutation.isPending
                  ? "삭제 중…"
                  : "삭제"}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {props.mode !== "create" && (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                disabled={isBusy}
                className="-ml-2 inline-flex h-11 items-center rounded-lg px-2 text-[14px] whitespace-nowrap lg:h-10 font-medium text-danger transition-colors duration-[180ms] hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-danger disabled:opacity-50 motion-reduce:transition-none"
              >
                {occurrence ? "이번 달 건너뛰기" : "삭제"}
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
                : props.mode !== "create"
                  ? "저장"
                  : isRecurring
                    ? "고정 내역 추가"
                    : "추가"}
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
