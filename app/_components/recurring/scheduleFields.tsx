import {
  DAY_OF_MONTH_MAX,
  DAY_OF_MONTH_MIN,
} from "../../_features/recurring/types";
import {
  fieldErrorClassName,
  fieldLabelClassName,
  inputClassName,
} from "../ui/styles";

/*
 * 정기 내역 폼과 내역 추가 폼('매월 고정 내역으로 등록')이 함께 쓰는
 * 반복일·시작 월·종료 월 입력과 검증.
 */

const DAY_OPTIONS = Array.from(
  { length: DAY_OF_MONTH_MAX - DAY_OF_MONTH_MIN + 1 },
  (_, index) => DAY_OF_MONTH_MIN + index,
);

/** 말일로 바뀔 수 있는 첫 반복일(2월은 28일까지만 있다). */
const CLAMPED_DAY_FROM = 29;

export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export type ScheduleErrors = Partial<Record<"startMonth" | "endMonth", string>>;

export function validateSchedule(
  startMonth: string,
  endMonth: string,
): ScheduleErrors {
  const next: ScheduleErrors = {};
  if (!MONTH_PATTERN.test(startMonth))
    next.startMonth = "시작 월을 골라 주세요.";
  if (endMonth !== "") {
    if (!MONTH_PATTERN.test(endMonth))
      next.endMonth = "종료 월은 YYYY-MM 형식으로 입력해 주세요.";
    else if (MONTH_PATTERN.test(startMonth) && endMonth < startMonth)
      next.endMonth = "종료 월은 시작 월보다 빠를 수 없어요.";
  }
  return next;
}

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

/** 매월 N일 선택 */
export function DayOfMonthField({
  id,
  label = "반복일",
  value,
  disabled,
  onChange,
  hintOnlyWhenClamped = false,
}: {
  id: string;
  label?: string;
  value: number;
  disabled: boolean;
  onChange: (day: number) => void;
  /** true면 말일 안내를 29 ~ 31일을 골랐을 때만 보인다. */
  hintOnlyWhenClamped?: boolean;
}) {
  const hintId = `${id}-hint`;
  const showHint = !hintOnlyWhenClamped || value >= CLAMPED_DAY_FROM;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={fieldLabelClassName}>
        {label}
      </label>
      <div className="flex items-center gap-2">
        <span className="text-[14px] text-fg-secondary">매월</span>
        <div className="relative w-28">
          <select
            id={id}
            value={value}
            onChange={(event) => onChange(Number(event.target.value))}
            aria-describedby={showHint ? hintId : undefined}
            disabled={disabled}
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
      {showHint && (
        <p id={hintId} className="text-[12px] text-fg-muted">
          그 달에 없는 날(29 ~ 31일)은 그 달 말일로 기록돼요.
        </p>
      )}
    </div>
  );
}

/** 시작 월 + 종료 월(선택) */
export function MonthRangeFields({
  idPrefix,
  startMonth,
  endMonth,
  errors,
  disabled,
  onStartChange,
  onEndChange,
}: {
  /** 입력 id는 `${idPrefix}-startMonth`, `${idPrefix}-endMonth` */
  idPrefix: string;
  startMonth: string;
  endMonth: string;
  errors: ScheduleErrors;
  disabled: boolean;
  onStartChange: (month: string) => void;
  onEndChange: (month: string) => void;
}) {
  const startId = `${idPrefix}-startMonth`;
  const endId = `${idPrefix}-endMonth`;
  const startErrorId = `${startId}-error`;
  const endHintId = `${endId}-hint`;
  const endErrorId = `${endId}-error`;

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor={startId} className={fieldLabelClassName}>
          시작 월
        </label>
        <input
          id={startId}
          type="month"
          value={startMonth}
          onChange={(event) => onStartChange(event.target.value)}
          aria-invalid={errors.startMonth ? true : undefined}
          aria-describedby={errors.startMonth ? startErrorId : undefined}
          disabled={disabled}
          className={`${inputClassName} tabular-nums scheme-light dark:scheme-dark`}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <label htmlFor={endId} className={fieldLabelClassName}>
          종료 월 <span className="font-normal text-fg-muted">(선택)</span>
        </label>
        <input
          id={endId}
          type="month"
          value={endMonth}
          min={MONTH_PATTERN.test(startMonth) ? startMonth : undefined}
          onChange={(event) => onEndChange(event.target.value)}
          aria-invalid={errors.endMonth ? true : undefined}
          aria-describedby={errors.endMonth ? endErrorId : endHintId}
          disabled={disabled}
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
  );
}
