"use client";

import { useId, useRef } from "react";
import {
  categoryDotClassName,
  getCategoryColor,
} from "../../_constants/categoryColors";
import type { Category, CategoryList } from "../../_features/categories/types";
import {
  type PeriodPreset,
  SEARCH_Q_MAX_LENGTH,
  SEARCH_RANGE_MAX_DAYS,
  type SearchKind,
  type SearchSort,
} from "../../_features/transactions/search";
import type { TransactionType } from "../../_features/transactions/types";
import { useHistoryFilters } from "../../_stores";
import EditCategoriesButton from "../categories/EditCategoriesButton";
import { ChevronDown } from "../recurring/scheduleFields";
import { panelClassName } from "../stats/format";
import SegmentedControl from "../ui/SegmentedControl";
import { LoadingLabel, Skeleton } from "../ui/Skeleton";
import { fieldErrorClassName, inputClassName } from "../ui/styles";

const PERIOD_OPTIONS = [
  { value: "month", label: "이번 달" },
  { value: "quarter", label: "최근 3개월" },
  { value: "year", label: "올해" },
  { value: "custom", label: "직접 선택" },
] as const satisfies readonly { value: PeriodPreset; label: string }[];

const SORT_OPTIONS = [
  { value: "date_desc", label: "최신순" },
  { value: "date_asc", label: "오래된순" },
  { value: "amount_desc", label: "금액 큰 순" },
  { value: "amount_asc", label: "금액 작은 순" },
] as const satisfies readonly { value: SearchSort; label: string }[];

const TYPE_OPTIONS = [
  { value: "all", label: "전체" },
  { value: "expense", label: "지출" },
  { value: "income", label: "수입" },
] as const satisfies readonly {
  value: TransactionType | "all";
  label: string;
}[];

const KIND_OPTIONS = [
  { value: "all", label: "전체" },
  { value: "single", label: "단건" },
  { value: "recurring", label: "정기" },
  { value: "installment", label: "할부" },
] as const satisfies readonly { value: SearchKind | "all"; label: string }[];

function MemoSearch() {
  const q = useHistoryFilters((state) => state.q);
  const update = useHistoryFilters((state) => state.update);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="relative min-w-0 flex-1 basis-full lg:basis-0">
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted"
        aria-hidden="true"
      >
        <path d="M9 14.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM13 13l3.5 3.5" />
      </svg>
      <input
        ref={inputRef}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label="메모 검색"
        placeholder="메모 검색"
        maxLength={SEARCH_Q_MAX_LENGTH}
        value={q}
        onChange={(event) => update({ q: event.target.value })}
        className={`${inputClassName} pr-10 pl-9`}
      />
      {q !== "" && (
        <button
          type="button"
          onClick={() => {
            update({ q: "" });
            inputRef.current?.focus();
          }}
          aria-label="검색어 지우기"
          className="absolute top-0 right-0 inline-flex size-10 items-center justify-center rounded-lg text-fg-muted transition-colors hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg"
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            className="size-3.5"
            aria-hidden="true"
          >
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      )}
    </div>
  );
}

/** 직접 선택한 기간. 잘못되면 검색을 멈추고 이유를 알려 준다. */
function CustomRange({ error }: { error: string | undefined }) {
  const messageId = useId();
  const from = useHistoryFilters((state) => state.customFrom);
  const to = useHistoryFilters((state) => state.customTo);
  const update = useHistoryFilters((state) => state.update);
  const inputProps = {
    type: "date",
    max: "9999-12-31",
    "aria-invalid": error ? true : undefined,
    "aria-describedby": messageId,
    className: `${inputClassName} min-w-0 tabular-nums scheme-light dark:scheme-dark`,
  } as const;

  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
      <div className="flex min-w-0 items-center gap-2 sm:w-[21rem]">
        <input
          {...inputProps}
          aria-label="시작일"
          value={from}
          onChange={(event) => update({ customFrom: event.target.value })}
        />
        <span aria-hidden="true" className="shrink-0 text-fg-muted">
          ~
        </span>
        <input
          {...inputProps}
          aria-label="종료일"
          value={to}
          onChange={(event) => update({ customTo: event.target.value })}
        />
      </div>
      <p
        id={messageId}
        aria-live="polite"
        className={error ? fieldErrorClassName : "text-[12px] text-fg-muted"}
      >
        {error ?? `최대 ${SEARCH_RANGE_MAX_DAYS}일까지 고를 수 있어요.`}
      </p>
    </div>
  );
}

/** 한 유형의 카테고리 칩(여러 개 선택). 사용자 카테고리의 순서·이름·색을 그대로 쓴다. */
function CategoryChips({
  label,
  categories,
  selected,
  onToggle,
}: {
  label: string;
  categories: readonly Category[];
  selected: readonly string[];
  onToggle: (id: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={`${label} 카테고리`}
      className="flex items-start gap-2.5"
    >
      <span
        aria-hidden="true"
        className="shrink-0 text-[12px] leading-9 text-fg-muted lg:leading-8"
      >
        {label}
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
        {categories.map((category) => (
          <label
            key={category.id}
            className="relative inline-flex h-9 max-w-full cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 text-[13px] font-medium text-fg-secondary transition-[background-color,border-color,color] duration-[180ms] select-none hover:bg-surface-hover hover:text-fg has-checked:border-cta has-checked:bg-cta has-checked:text-cta-fg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg motion-reduce:transition-none lg:h-8"
          >
            <input
              type="checkbox"
              checked={selected.includes(category.id)}
              onChange={() => onToggle(category.id)}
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
    </div>
  );
}

/** 검색·필터 패널. 1줄 검색·기간·정렬, 2줄 유형·성격·초기화, 3줄 카테고리 칩 */
export default function HistoryFilters({
  range,
  rangeError,
  categories,
  categoryIds,
  isDefault,
}: {
  /** 지금 조회하는 기간. '직접 선택'을 누르면 이 값에서 시작한다. */
  range: { from: string; to: string };
  rangeError: string | undefined;
  /** 불러오는 중이면 undefined */
  categories: CategoryList | undefined;
  /** 선택한 카테고리 중 지금도 있는 것 */
  categoryIds: readonly string[];
  isDefault: boolean;
}) {
  const id = useId();
  const { preset, sort, type, kind, update, reset } = useHistoryFilters();

  const changePreset = (next: PeriodPreset) =>
    update(
      next === "custom"
        ? { preset: next, customFrom: range.from, customTo: range.to }
        : { preset: next },
    );

  // 유형을 바꾸면 다른 유형의 선택된 칩을 해제한다.
  const changeType = (next: TransactionType | "all") =>
    update({
      type: next,
      categoryIds: categoryIds.filter(
        (categoryId) =>
          next === "all" ||
          categories?.[next].some((category) => category.id === categoryId),
      ),
    });

  const toggleCategory = (categoryId: string) =>
    update({
      categoryIds: categoryIds.includes(categoryId)
        ? categoryIds.filter((item) => item !== categoryId)
        : [...categoryIds, categoryId],
    });

  return (
    <section
      aria-label="검색과 필터"
      className={`${panelClassName} flex flex-col gap-3 p-3 md:p-4`}
    >
      <div className="flex flex-wrap items-center gap-2 md:gap-3">
        <MemoSearch />
        <div className="w-full sm:w-[22rem]">
          <SegmentedControl
            name={`${id}-period`}
            legend="기간"
            value={preset}
            options={PERIOD_OPTIONS}
            onChange={changePreset}
          />
        </div>
        <div className="relative w-full sm:ml-auto sm:w-36 lg:ml-0">
          <select
            aria-label="정렬"
            value={sort}
            onChange={(event) =>
              update({ sort: event.target.value as SearchSort })
            }
            className={`${inputClassName} cursor-pointer appearance-none pr-9`}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown />
        </div>
      </div>

      {preset === "custom" && <CustomRange error={rangeError} />}

      <div className="flex flex-wrap items-center gap-2 md:gap-3">
        <div className="w-full sm:w-52">
          <SegmentedControl
            name={`${id}-type`}
            legend="유형"
            value={type}
            options={TYPE_OPTIONS}
            onChange={changeType}
          />
        </div>
        <div className="min-w-0 flex-1 sm:w-64 sm:flex-none">
          <SegmentedControl
            name={`${id}-kind`}
            legend="성격"
            value={kind}
            options={KIND_OPTIONS}
            onChange={(next) => update({ kind: next })}
          />
        </div>
        <button
          type="button"
          onClick={reset}
          disabled={isDefault}
          className="ml-auto inline-flex h-10 items-center rounded-lg border border-line px-3.5 text-[13px] font-medium whitespace-nowrap text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
        >
          초기화
        </button>
      </div>

      <div className="flex items-start gap-3 border-t border-line-subtle pt-3">
        {categories ? (
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {type !== "income" && (
              <CategoryChips
                label="지출"
                categories={categories.expense}
                selected={categoryIds}
                onToggle={toggleCategory}
              />
            )}
            {type !== "expense" && (
              <CategoryChips
                label="수입"
                categories={categories.income}
                selected={categoryIds}
                onToggle={toggleCategory}
              />
            )}
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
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
        )}
        <div className="flex h-9 shrink-0 items-center lg:h-8">
          <EditCategoriesButton
            type={type === "income" ? "income" : "expense"}
          />
        </div>
      </div>
    </section>
  );
}
