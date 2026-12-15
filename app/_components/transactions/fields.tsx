import {
  ExpenseCategory,
  IncomeCategory,
  expenseCategoryLabel,
  incomeCategoryLabel,
} from "../../_constants/categories";
import type { TransactionType } from "../../_features/transactions/types";
import { formatNumber } from "../../_lib/format";
import {
  fieldErrorClassName,
  fieldLabelClassName,
  inputClassName,
} from "../ui/styles";

/*
 * 내역 폼과 정기 내역 폼이 함께 쓰는 입력 필드와 규칙.
 */

export const TYPE_OPTIONS = [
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

export const DEFAULT_CATEGORY: Record<TransactionType, string> = {
  expense: ExpenseCategory.FOOD,
  income: IncomeCategory.SALARY,
};

/** 서버 CHECK 제약(1 ~ 1,000,000,000)과 같은 금액 범위. */
const MIN_AMOUNT = 1;
const MAX_AMOUNT = 1_000_000_000;
/** 입력 자릿수 상한. 10억은 10자리라서 그보다 긴 입력은 받지 않는다. */
const MAX_AMOUNT_DIGITS = String(MAX_AMOUNT).length;
export const MEMO_MAX_LENGTH = 40;

/** 입력값에서 숫자만 남긴다(앞자리 0 제거, 자릿수 상한). */
function toAmountDigits(raw: string) {
  return raw
    .replace(/\D/g, "")
    .replace(/^0+(?=\d)/, "")
    .slice(0, MAX_AMOUNT_DIGITS);
}

export function validateAmount(amountDigits: string): string | undefined {
  const amount = Number(amountDigits);
  if (amountDigits === "") return "금액을 입력해 주세요.";
  if (!Number.isFinite(amount) || amount < MIN_AMOUNT)
    return "0원보다 큰 금액을 입력해 주세요.";
  if (amount > MAX_AMOUNT)
    return `금액은 ${formatNumber(MAX_AMOUNT)}원 이하로 입력해 주세요.`;
  return undefined;
}

/** 큰 숫자 금액 입력. inputMode numeric, 천 단위 쉼표, 오른쪽 '원'. */
export function AmountField({
  id,
  label = "금액",
  type,
  digits,
  error,
  disabled,
  onChange,
}: {
  id: string;
  label?: string;
  type: TransactionType;
  digits: string;
  error: string | undefined;
  disabled: boolean;
  onChange: (digits: string) => void;
}) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={fieldLabelClassName}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          data-autofocus
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          value={digits === "" ? "" : formatNumber(Number(digits))}
          onChange={(event) => onChange(toAmountDigits(event.target.value))}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hintId}
          disabled={disabled}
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
  );
}

/** 유형에 맞는 카테고리 칩(라디오 그룹) */
export function CategoryField({
  name,
  type,
  value,
  disabled,
  onChange,
}: {
  name: string;
  type: TransactionType;
  value: string;
  disabled: boolean;
  onChange: (category: string) => void;
}) {
  return (
    <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-2">
      <legend className={`${fieldLabelClassName} mb-2`}>카테고리</legend>
      <div className="flex flex-wrap gap-2">
        {CATEGORY_OPTIONS[type].map((option) => (
          <label
            key={option.value}
            className="inline-flex h-9 cursor-pointer items-center rounded-full lg:h-8 border border-line px-3.5 text-[13px] font-medium text-fg-secondary transition-[background-color,border-color,color] duration-[180ms] select-none hover:bg-surface-hover hover:text-fg has-checked:border-cta has-checked:bg-cta has-checked:text-cta-fg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg motion-reduce:transition-none"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
