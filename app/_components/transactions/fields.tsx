import {
  categoryDotClassName,
  getCategoryColor,
} from "../../_constants/categoryColors";
import type { Category } from "../../_features/categories/types";
import type { TransactionType } from "../../_features/transactions/types";
import { formatNumber } from "../../_lib/format";
import { LoadingLabel, Skeleton } from "../ui/Skeleton";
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

/**
 * 고른 카테고리 id. 아직 고르지 않았거나(빈 값) 고른 카테고리가 목록에 없으면
 * (유형을 바꿨거나 관리에서 지웠으면) 그 유형의 첫 카테고리를 쓴다. 불러오는 중이면 "".
 */
export function resolveCategoryId(
  selected: string,
  categories: readonly Category[] | undefined,
) {
  if (!categories) return "";
  return categories.some((category) => category.id === selected)
    ? selected
    : (categories[0]?.id ?? "");
}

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

/**
 * 유형에 맞는 카테고리 칩(라디오 그룹). 사용자 카테고리의 순서·이름·색을 그대로 보여 준다.
 * 라벨 오른쪽 '관리'는 카테고리 관리 드로어를 연다.
 */
export function CategoryField({
  name,
  categories,
  value,
  error,
  disabled,
  onChange,
  onManage,
}: {
  name: string;
  /** 그 유형의 카테고리(순서대로). 불러오는 중이면 undefined */
  categories: readonly Category[] | undefined;
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (categoryId: string) => void;
  onManage: () => void;
}) {
  const errorId = `${name}-error`;
  return (
    <fieldset
      disabled={disabled}
      aria-describedby={error ? errorId : undefined}
      className="flex min-w-0 flex-col gap-2"
    >
      <legend className="sr-only">카테고리</legend>
      <div className="-my-1 flex items-center justify-between">
        <span aria-hidden="true" className={fieldLabelClassName}>
          카테고리
        </span>
        <button
          type="button"
          onClick={onManage}
          aria-label="카테고리 관리"
          className="-mr-2 inline-flex h-8 items-center rounded-md px-2 text-[12.5px] font-medium text-fg-muted underline-offset-4 transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-50 motion-reduce:transition-none lg:h-7"
        >
          관리
        </button>
      </div>
      {!categories ? (
        <div className="flex flex-wrap gap-2">
          {/* 칩 폭을 조금씩 달리해 실제 목록처럼 보이게 한다. */}
          {["w-16", "w-14", "w-[4.5rem]", "w-[3.75rem]", "w-14"].map(
            (width, index) => (
              <Skeleton
                key={index}
                className={`h-9 rounded-full lg:h-8 ${width}`}
              />
            ),
          )}
          <LoadingLabel label="카테고리 불러오는 중" />
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <label
              key={category.id}
              className="inline-flex h-9 max-w-full cursor-pointer items-center gap-1.5 rounded-full border border-line px-3.5 text-[13px] font-medium text-fg-secondary transition-[background-color,border-color,color] duration-[180ms] select-none hover:bg-surface-hover hover:text-fg has-checked:border-cta has-checked:bg-cta has-checked:text-cta-fg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg motion-reduce:transition-none lg:h-8"
            >
              <input
                type="radio"
                name={name}
                value={category.id}
                checked={value === category.id}
                onChange={() => onChange(category.id)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`${categoryDotClassName} size-2 ${getCategoryColor(category.color).bgClass}`}
              />
              <span className="truncate">{category.name}</span>
            </label>
          ))}
        </div>
      )}
      {error && (
        <p id={errorId} className={fieldErrorClassName}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
