import {
  describeSplit,
  formatDotDate,
  hasClampedMonth,
  installmentDates,
  splitInstallmentAmounts,
} from "../../_features/installments/schedule";
import {
  INSTALLMENT_MONTHS_MAX,
  INSTALLMENT_MONTHS_MIN,
} from "../../_features/installments/types";
import {
  fieldErrorClassName,
  fieldLabelClassName,
  inputClassName,
} from "../ui/styles";

/*
 * 내역 추가 폼의 '할부' 결제 방식 입력: 개월 수(빠른 선택 + 직접 입력)와 회차 미리보기.
 */

const QUICK_MONTHS = [2, 3, 6, 12] as const;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function validateInstallment(
  monthsDigits: string,
  amountDigits: string,
): Partial<Record<"amount" | "months", string>> {
  const months = Number(monthsDigits);
  if (
    monthsDigits === "" ||
    !Number.isInteger(months) ||
    months < INSTALLMENT_MONTHS_MIN ||
    months > INSTALLMENT_MONTHS_MAX
  ) {
    return {
      months: `할부 개월 수는 ${INSTALLMENT_MONTHS_MIN} ~ ${INSTALLMENT_MONTHS_MAX}개월로 입력해 주세요.`,
    };
  }
  if (amountDigits !== "" && Number(amountDigits) < months)
    return {
      amount: "총 결제 금액은 할부 개월 수 이상이어야 해요(회차마다 1원 이상).",
    };
  return {};
}

/** 개월 수 빠른 선택 칩 + 직접 입력 */
export function InstallmentMonthsField({
  id,
  monthsDigits,
  error,
  disabled,
  onChange,
}: {
  id: string;
  monthsDigits: string;
  error: string | undefined;
  disabled: boolean;
  onChange: (digits: string) => void;
}) {
  const errorId = `${id}-error`;
  return (
    <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-2">
      <legend className={`${fieldLabelClassName} mb-2`}>할부 개월 수</legend>
      <div className="flex flex-wrap items-center gap-2">
        {QUICK_MONTHS.map((months) => (
          <label
            key={months}
            className="inline-flex h-9 cursor-pointer items-center rounded-full border border-line px-3.5 text-[13px] font-medium text-fg-secondary tabular-nums transition-[background-color,border-color,color] duration-[180ms] select-none hover:bg-surface-hover hover:text-fg has-checked:border-cta has-checked:bg-cta has-checked:text-cta-fg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg motion-reduce:transition-none lg:h-8"
          >
            <input
              type="radio"
              name={`${id}-quick`}
              value={months}
              checked={monthsDigits === String(months)}
              onChange={() => onChange(String(months))}
              className="sr-only"
            />
            {months}개월
          </label>
        ))}
        <div className="relative w-[6.5rem]">
          <label htmlFor={id} className="sr-only">
            할부 개월 수 직접 입력
          </label>
          <input
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="직접"
            value={monthsDigits}
            onChange={(event) =>
              onChange(event.target.value.replace(/\D/g, "").slice(0, 2))
            }
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={`${inputClassName} h-9 pr-12 text-right tabular-nums lg:h-8`}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[13px] text-fg-muted"
          >
            개월
          </span>
        </div>
      </div>
      {error ? (
        <p id={errorId} className={fieldErrorClassName}>
          {error}
        </p>
      ) : (
        <p className="text-[12px] text-fg-muted">
          {INSTALLMENT_MONTHS_MIN} ~ {INSTALLMENT_MONTHS_MAX}개월, 무이자로 나눠
          내요.
        </p>
      )}
    </fieldset>
  );
}

/** 회차 미리보기 한 줄(1px 구분선 띠). 입력이 덜 됐으면 안내만 보인다. */
export function InstallmentPreview({
  amountDigits,
  monthsDigits,
  startDate,
}: {
  amountDigits: string;
  monthsDigits: string;
  startDate: string;
}) {
  const total = Number(amountDigits);
  const months = Number(monthsDigits);
  const isReady =
    amountDigits !== "" &&
    Number.isInteger(months) &&
    months >= INSTALLMENT_MONTHS_MIN &&
    months <= INSTALLMENT_MONTHS_MAX &&
    total >= months &&
    total <= 1_000_000_000 &&
    DATE_PATTERN.test(startDate);

  if (!isReady) {
    return (
      <p
        aria-live="polite"
        className="border-y border-line-subtle py-2.5 text-[12px] text-fg-muted"
      >
        총 결제 금액, 개월 수, 첫 결제일을 넣으면 회차별 금액이 보여요.
      </p>
    );
  }

  const amounts = splitInstallmentAmounts(total, months);
  const dates = installmentDates(startDate, months);
  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-0.5 border-y border-line-subtle py-2.5 text-[12px] leading-5 text-fg-muted tabular-nums"
    >
      <p className="text-[13px] font-medium text-fg">
        {describeSplit(amounts)}
      </p>
      <p>
        {formatDotDate(dates[0])} ~ {formatDotDate(dates[dates.length - 1])} ·{" "}
        {months}회
      </p>
      {hasClampedMonth(startDate, dates) && (
        <p>그 날짜가 없는 달은 말일에 결제돼요.</p>
      )}
    </div>
  );
}
