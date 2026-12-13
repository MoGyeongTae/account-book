"use client";

import { type FormEvent, useId, useState } from "react";
import { currentMonth } from "../../_features/recurring/api";
import {
  useCreateRecurringRule,
  useUpdateRecurringRule,
} from "../../_features/recurring/queries";
import {
  DAY_OF_MONTH_MAX,
  DAY_OF_MONTH_MIN,
  type RecurringRule,
  type RecurringRuleInput,
} from "../../_features/recurring/types";
import type { TransactionType } from "../../_features/transactions/types";
import SegmentedControl from "../ui/SegmentedControl";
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
} from "../transactions/fields";

const DAY_OPTIONS = Array.from(
  { length: DAY_OF_MONTH_MAX - DAY_OF_MONTH_MIN + 1 },
  (_, index) => DAY_OF_MONTH_MIN + index,
);

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

type FieldErrors = Partial<
  Record<"amount" | "startMonth" | "endMonth", string>
>;

type RecurringRuleFormProps =
  | { mode: "create"; onDone: () => void }
  | { mode: "edit"; rule: RecurringRule; onDone: () => void };

function ChevronDown() {
  return (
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
  );
}

/** 정기 내역(반복 규칙) 추가·수정 폼 */
export default function RecurringRuleForm(props: RecurringRuleFormProps) {
  const initial = props.mode === "edit" ? props.rule : null;
  const formId = useId();

  const [type, setType] = useState<TransactionType>(initial?.type ?? "expense");
  const [category, setCategory] = useState<string>(
    initial?.category ?? DEFAULT_CATEGORY.expense,
  );
  const [amountDigits, setAmountDigits] = useState(
    initial ? String(initial.amount) : "",
  );
  const [dayOfMonth, setDayOfMonth] = useState(initial?.dayOfMonth ?? 1);
  const [memo, setMemo] = useState(initial?.memo ?? "");
  const [startMonth, setStartMonth] = useState(
    initial?.startMonth ?? currentMonth(),
  );
  const [endMonth, setEndMonth] = useState(initial?.endMonth ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});

  const createMutation = useCreateRecurringRule();
  const updateMutation = useUpdateRecurringRule();
  const mutation = props.mode === "create" ? createMutation : updateMutation;
  const isBusy = mutation.isPending;

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    setCategory(
      initial && initial.type === next
        ? initial.category
        : DEFAULT_CATEGORY[next],
    );
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = { amount: validateAmount(amountDigits) };
    if (!MONTH_PATTERN.test(startMonth))
      next.startMonth = "시작 월을 골라 주세요.";
    if (endMonth !== "") {
      if (!MONTH_PATTERN.test(endMonth))
        next.endMonth = "종료 월은 YYYY-MM 형식으로 입력해 주세요.";
      else if (MONTH_PATTERN.test(startMonth) && endMonth < startMonth)
        next.endMonth = "종료 월은 시작 월보다 빠를 수 없어요.";
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalid = (["amount", "startMonth", "endMonth"] as const).find(
      (field) => nextErrors[field],
    );
    if (firstInvalid) {
      document.getElementById(`${formId}-${firstInvalid}`)?.focus();
      return;
    }

    const input: RecurringRuleInput = {
      type,
      category,
      amount: Number(amountDigits),
      memo: memo.trim(),
      dayOfMonth,
      startMonth,
      endMonth: endMonth === "" ? null : endMonth,
    };

    try {
      if (props.mode === "create") await createMutation.mutateAsync(input);
      else
        await updateMutation.mutateAsync({ id: props.rule.id, patch: input });
      props.onDone();
    } catch {
      // 에러 메시지는 아래 alert로 표시한다.
    }
  };

  const clearError = (field: keyof FieldErrors) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const dayHintId = `${formId}-day-hint`;
  const startErrorId = `${formId}-startMonth-error`;
  const endHintId = `${formId}-endMonth-hint`;
  const endErrorId = `${formId}-endMonth-error`;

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

        <AmountField
          id={`${formId}-amount`}
          type={type}
          digits={amountDigits}
          error={errors.amount}
          disabled={isBusy}
          onChange={(digits) => {
            setAmountDigits(digits);
            clearError("amount");
          }}
        />

        <div className="flex flex-col gap-2">
          <label htmlFor={`${formId}-day`} className={fieldLabelClassName}>
            반복일
          </label>
          <div className="flex items-center gap-2">
            <span className="text-[14px] text-fg-secondary">매월</span>
            <div className="relative w-28">
              <select
                id={`${formId}-day`}
                value={dayOfMonth}
                onChange={(event) => setDayOfMonth(Number(event.target.value))}
                aria-describedby={dayHintId}
                disabled={isBusy}
                className={`${inputClassName} cursor-pointer appearance-none pr-9 tabular-nums`}
              >
                {DAY_OPTIONS.map((day) => (
                  <option key={day} value={day}>
                    {day}일
                  </option>
                ))}
              </select>
              <ChevronDown />
            </div>
          </div>
          <p id={dayHintId} className="text-[12px] text-fg-muted">
            그 달에 없는 날(29 ~ 31일)은 그 달 말일로 기록돼요.
          </p>
        </div>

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
            placeholder={type === "income" ? "예: 월급" : "예: 인터넷 요금"}
            value={memo}
            onChange={(event) => setMemo(event.target.value)}
            disabled={isBusy}
            className={inputClassName}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex min-w-0 flex-col gap-2">
            <label
              htmlFor={`${formId}-startMonth`}
              className={fieldLabelClassName}
            >
              시작 월
            </label>
            <input
              id={`${formId}-startMonth`}
              type="month"
              value={startMonth}
              onChange={(event) => {
                setStartMonth(event.target.value);
                clearError("startMonth");
              }}
              aria-invalid={errors.startMonth ? true : undefined}
              aria-describedby={errors.startMonth ? startErrorId : undefined}
              disabled={isBusy}
              className={`${inputClassName} tabular-nums scheme-light dark:scheme-dark`}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <label
              htmlFor={`${formId}-endMonth`}
              className={fieldLabelClassName}
            >
              종료 월 <span className="font-normal text-fg-muted">(선택)</span>
            </label>
            <input
              id={`${formId}-endMonth`}
              type="month"
              value={endMonth}
              min={MONTH_PATTERN.test(startMonth) ? startMonth : undefined}
              onChange={(event) => {
                setEndMonth(event.target.value);
                clearError("endMonth");
              }}
              aria-invalid={errors.endMonth ? true : undefined}
              aria-describedby={errors.endMonth ? endErrorId : endHintId}
              disabled={isBusy}
              className={`${inputClassName} tabular-nums scheme-light dark:scheme-dark`}
            />
          </div>
          {errors.startMonth && (
            <p
              id={startErrorId}
              className={`${fieldErrorClassName} col-span-2 -mt-1`}
            >
              {errors.startMonth}
            </p>
          )}
          {errors.endMonth ? (
            <p
              id={endErrorId}
              className={`${fieldErrorClassName} col-span-2 -mt-1`}
            >
              {errors.endMonth}
            </p>
          ) : (
            <p
              id={endHintId}
              className="col-span-2 -mt-1 text-[12px] text-fg-muted"
            >
              종료 월을 비워 두면 끝없이 반복해요.
            </p>
          )}
        </div>

        {props.mode === "edit" && (
          <p className="border-t border-line-subtle pt-4 text-[12px] leading-5 text-fg-muted">
            저장하면 따로 수정하거나 건너뛰지 않은 모든 달(지난 달 포함)에 바로
            적용돼요. 특정 달만 바꾸려면 달력에서 그 날의 내역을 눌러 주세요.
          </p>
        )}
      </div>

      <div className="shrink-0 border-t border-line bg-canvas px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:px-6 lg:py-4">
        <p
          role="alert"
          className={`${fieldErrorClassName} mb-3 whitespace-pre-line empty:hidden`}
        >
          {mutation.error ? mutation.error.message : ""}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={props.onDone}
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
            {isBusy ? "저장 중…" : props.mode === "create" ? "추가" : "저장"}
          </button>
        </div>
      </div>
    </form>
  );
}
