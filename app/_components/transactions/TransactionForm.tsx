"use client";

import { type FormEvent, useId, useRef, useState } from "react";
import { useTypeCategories } from "../../_features/categories/queries";
import { useCreateInstallment } from "../../_features/installments/queries";
import {
  daysInMonth,
  isVirtualId,
  occurrenceDate,
} from "../../_features/recurring/projection";
import {
  useCreateRecurringRule,
  useRemoveRecurringRule,
  useSaveOccurrence,
  useSkipOccurrence,
} from "../../_features/recurring/queries";
import {
  useCreateTransaction,
  useRemoveTransaction,
  useUpdateTransaction,
} from "../../_features/transactions/queries";
import {
  formatInstallmentRange,
  type getInstallment,
  type Transaction,
  type TransactionInput,
  type TransactionType,
} from "../../_features/transactions/types";
import { formatMonthLabel } from "../../_lib/date";
import { type PaymentMethod, useCategoryManager } from "../../_stores";
import {
  DayOfMonthField,
  MonthRangeFields,
  type ScheduleErrors,
  validateSchedule,
} from "../recurring/scheduleFields";
import SegmentedControl from "../ui/SegmentedControl";
import {
  dangerButtonClassName,
  dangerTextButtonClassName,
  fieldErrorClassName,
  fieldLabelClassName,
  inputClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "../ui/styles";
import { useConfirmFocus } from "../ui/useConfirmFocus";
import {
  AmountField,
  CategoryField,
  MEMO_MAX_LENGTH,
  TYPE_OPTIONS,
  resolveCategoryId,
  validateAmount,
} from "./fields";
import {
  InstallmentMonthsField,
  InstallmentPreview,
  validateInstallment,
} from "./installmentFields";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

type FieldErrors = Partial<
  Record<"amount" | "date" | "months" | "category", string>
> &
  ScheduleErrors;

const CATEGORY_LOADING_MESSAGE =
  "카테고리를 불러오는 중이에요. 잠시 후 다시 시도해 주세요.";

type InstallmentInfo = NonNullable<ReturnType<typeof getInstallment>>;

const METHOD_OPTIONS = {
  expense: [
    { value: "single", label: "단건" },
    { value: "recurring", label: "매월 고정" },
    { value: "installment", label: "할부" },
  ],
  income: [
    { value: "single", label: "단건" },
    { value: "recurring", label: "매월 고정" },
  ],
} as const satisfies Record<
  TransactionType,
  readonly { value: PaymentMethod; label: string }[]
>;

const DEFAULT_INSTALLMENT_MONTHS = "3";

/** savedDate: 저장 뒤 캘린더에서 보여 줄 날짜(내역 날짜, 고정 내역은 첫 발생일). */
type Done = (savedDate?: string) => void;

/**
 * create: 새 내역, edit: 직접 만든(또는 저장된) 내역 수정·삭제,
 * occurrence: 정기 내역의 한 달 발생분. 저장은 그 달만 실제 내역으로 저장하고(PUT occurrences),
 * 삭제는 그 달만 건너뛰기(DELETE occurrences)와 규칙 삭제(DELETE /recurring/:id) 중에 고른다.
 * 유형은 규칙을 따르고 날짜는 그 달 안에서만 고른다.
 * installment: 할부 회차 내역. 그 회차만 고친다(PATCH /transactions/:id). 유형은 지출로 고정.
 * create에서만 결제 방식(단건 · 매월 고정 · 할부)을 고른다. 매월 고정은 POST /recurring,
 * 할부(지출만)는 POST /installments로 저장한다.
 */
type TransactionFormProps =
  | { mode: "create"; date: string; method: PaymentMethod; onDone: Done }
  | { mode: "edit"; transaction: Transaction; onDone: Done }
  | {
      mode: "occurrence";
      transaction: Transaction;
      occurrence: { ruleId: string; month: string };
      onDone: Done;
      /** 규칙 전체를 고치는 정기 내역 편집으로 넘어간다. */
      onEditRule: () => void;
    }
  | {
      mode: "installment";
      transaction: Transaction;
      installment: InstallmentInfo;
      onDone: Done;
      /** 정기 · 할부 시트의 할부 탭으로 넘어간다. */
      onManage: () => void;
    };

export default function TransactionForm(props: TransactionFormProps) {
  const initial = props.mode === "create" ? null : props.transaction;
  const occurrence = props.mode === "occurrence" ? props.occurrence : null;
  const installment = props.mode === "installment" ? props.installment : null;
  const formId = useId();

  const [type, setType] = useState<TransactionType>(initial?.type ?? "expense");
  // 고른 카테고리 id. 빈 값이면 그 유형의 첫 카테고리를 쓴다(resolveCategoryId).
  const [category, setCategory] = useState<string>(initial?.categoryId ?? "");
  const { categories } = useTypeCategories(type);
  const categoryId = resolveCategoryId(category, categories);
  const openCategoryManager = useCategoryManager((state) => state.open);
  const [date, setDate] = useState(
    initial?.date ?? (props.mode === "create" ? props.date : ""),
  );
  const [amountDigits, setAmountDigits] = useState(
    initial ? String(initial.amount) : "",
  );
  const [memo, setMemo] = useState(initial?.memo ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  // 결제 방식(create 전용). 매월 고정은 날짜 대신 반복일·시작 월·종료 월을,
  // 할부는 총 결제 금액·개월 수·첫 결제일을 받는다.
  const [method, setMethod] = useState<PaymentMethod>(
    props.mode === "create" ? props.method : "single",
  );
  const isRecurring = method === "recurring";
  const isInstallment = method === "installment";
  const [monthsDigits, setMonthsDigits] = useState(DEFAULT_INSTALLMENT_MONTHS);
  const [dayOfMonth, setDayOfMonth] = useState(() =>
    props.mode === "create" && DATE_PATTERN.test(props.date)
      ? Number(props.date.slice(8, 10))
      : 1,
  );
  const [startMonth, setStartMonth] = useState(() =>
    props.mode === "create" && DATE_PATTERN.test(props.date)
      ? props.date.slice(0, 7)
      : "",
  );
  const [endMonth, setEndMonth] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const { triggerRef, cancelRef } = useConfirmFocus(confirmingDelete);

  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const removeTransactionMutation = useRemoveTransaction();
  const saveOccurrenceMutation = useSaveOccurrence();
  const skipOccurrenceMutation = useSkipOccurrence();
  const removeRuleMutation = useRemoveRecurringRule();
  // isPending이 화면에 반영되기 전에 들어온 두 번째 클릭(더블클릭)을 막는다.
  const isRemoving = useRef(false);
  const createRuleMutation = useCreateRecurringRule();
  const createInstallmentMutation = useCreateInstallment();
  const activeMutation =
    props.mode === "create"
      ? isRecurring
        ? createRuleMutation
        : isInstallment
          ? createInstallmentMutation
          : createMutation
      : props.mode === "occurrence"
        ? saveOccurrenceMutation
        : updateMutation;
  const isBusy =
    activeMutation.isPending ||
    removeTransactionMutation.isPending ||
    skipOccurrenceMutation.isPending ||
    removeRuleMutation.isPending;
  // 정기 내역의 삭제 범위를 고르는 동안에는 앞서 실패한 저장 오류 대신 삭제 오류만 보여 준다.
  const submitError =
    occurrence && confirmingDelete
      ? (skipOccurrenceMutation.error ?? removeRuleMutation.error)
      : (activeMutation.error ?? removeTransactionMutation.error);

  const resetCreateMutations = () => {
    createMutation.reset();
    createRuleMutation.reset();
    createInstallmentMutation.reset();
  };

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    // 할부는 지출만 된다. 수입으로 바꾸면 단건으로 돌린다(금액·메모·날짜는 그대로).
    if (next === "income" && method === "installment") {
      setMethod("single");
      setErrors((prev) => ({ amount: prev.amount }));
      resetCreateMutations();
    }
    // 유형이 바뀌면 그 유형의 카테고리 목록으로 바꾼다. 원래 값으로 돌아오면 복원.
    setCategory(initial && initial.type === next ? initial.categoryId : "");
  };

  const handleMethodChange = (next: PaymentMethod) => {
    // 매월 고정으로 바꿀 때마다 지금 고른 날짜로 반복일·시작 월을 채운다(2026-12-15 → 15일, 2026-12).
    if (next === "recurring" && DATE_PATTERN.test(date)) {
      setDayOfMonth(Number(date.slice(8, 10)));
      setStartMonth(date.slice(0, 7));
    }
    setMethod(next);
    setErrors({});
    resetCreateMutations();
  };

  const clearError = (field: keyof FieldErrors) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleAmountChange = (digits: string) => {
    setAmountDigits(digits);
    if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {
      amount: validateAmount(amountDigits),
      category: categoryId === "" ? CATEGORY_LOADING_MESSAGE : undefined,
    };
    if (isRecurring)
      return { ...next, ...validateSchedule(startMonth, endMonth) };
    if (isInstallment) {
      const installmentErrors = validateInstallment(monthsDigits, amountDigits);
      next.months = installmentErrors.months;
      next.amount ??= installmentErrors.amount;
    }
    if (!DATE_PATTERN.test(date))
      next.date = isInstallment
        ? "첫 결제일을 선택해 주세요."
        : "날짜를 선택해 주세요.";
    else if (occurrence && date.slice(0, 7) !== occurrence.month)
      next.date = `${formatMonthLabel(occurrence.month)} 안의 날짜를 골라 주세요.`;
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy || confirmingDelete) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalid = (
      [
        "amount",
        "months",
        "date",
        "startMonth",
        "endMonth",
        "category",
      ] as const
    ).find((field) => nextErrors[field]);
    if (firstInvalid) {
      document.getElementById(`${formId}-${firstInvalid}`)?.focus();
      return;
    }

    if (isRecurring) {
      try {
        await createRuleMutation.mutateAsync({
          type,
          categoryId,
          amount: Number(amountDigits),
          memo: memo.trim(),
          dayOfMonth,
          startMonth,
          endMonth: endMonth === "" ? null : endMonth,
        });
        props.onDone(occurrenceDate(startMonth, dayOfMonth));
      } catch {
        // 에러 메시지는 submitError로 표시한다.
      }
      return;
    }

    if (isInstallment) {
      try {
        await createInstallmentMutation.mutateAsync({
          categoryId,
          totalAmount: Number(amountDigits),
          totalMonths: Number(monthsDigits),
          startDate: date,
          memo: memo.trim(),
        });
        props.onDone(date);
      } catch {
        // 에러 메시지는 submitError로 표시한다.
      }
      return;
    }

    const input: TransactionInput = {
      type,
      categoryId,
      date,
      amount: Number(amountDigits),
      memo: memo.trim(),
    };

    try {
      const saved =
        props.mode === "create"
          ? await createMutation.mutateAsync(input)
          : props.mode !== "occurrence"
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
                  categoryId: input.categoryId,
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
      await removeTransactionMutation.mutateAsync(props.transaction.id);
      props.onDone();
    } catch {
      // 에러 메시지는 submitError로 표시한다.
    }
  };

  const handleSkipOccurrence = async () => {
    if (!occurrence || isBusy || isRemoving.current) return;
    isRemoving.current = true;
    removeRuleMutation.reset();
    try {
      await skipOccurrenceMutation.mutateAsync(occurrence);
      props.onDone();
    } catch {
      // 에러 메시지는 submitError로 표시한다.
    } finally {
      isRemoving.current = false;
    }
  };

  const handleRemoveRule = async () => {
    if (!occurrence || isBusy || isRemoving.current) return;
    isRemoving.current = true;
    skipOccurrenceMutation.reset();
    try {
      await removeRuleMutation.mutateAsync(occurrence.ruleId);
      props.onDone();
    } catch {
      // 에러 메시지는 submitError로 표시한다.
    } finally {
      isRemoving.current = false;
    }
  };

  const cancelOccurrenceDelete = () => {
    skipOccurrenceMutation.reset();
    removeRuleMutation.reset();
    setConfirmingDelete(false);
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
        ) : installment ? (
          // 할부 회차: 정기 발생분 배너와 같은 톤. 유형은 지출로 고정한다.
          <div className="-mt-1 flex items-start justify-between gap-3 border-b border-line-subtle pb-4">
            <p className="text-[13px] leading-5 text-fg-secondary">
              <span className="font-medium text-fg tabular-nums">
                {formatInstallmentRange(installment).replace("/", " / ")}회차
                {installment.endIndex &&
                installment.endIndex !== installment.index
                  ? " 선결제 내역만 수정됩니다"
                  : " 내역만 수정됩니다"}
              </span>
              <br />
              {installment.endIndex &&
              installment.endIndex !== installment.index
                ? "여러 회차를 한 번에 낸 내역이에요. 다른 회차는 그대로예요."
                : installment.isPrepaid
                  ? "선결제한 회차예요. 다른 회차는 그대로예요."
                  : "할부 지출이에요. 다른 회차는 그대로예요."}
            </p>
            <button
              type="button"
              onClick={
                props.mode === "installment" ? props.onManage : undefined
              }
              disabled={isBusy}
              className="-mr-2 inline-flex h-9 shrink-0 items-center rounded-md px-2 text-[13px] font-medium text-fg-secondary underline-offset-4 transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-50 motion-reduce:transition-none lg:h-8"
            >
              할부 관리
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
          label={isInstallment ? "총 결제 금액" : "금액"}
          type={type}
          digits={amountDigits}
          error={errors.amount}
          disabled={isBusy}
          onChange={handleAmountChange}
        />

        {props.mode === "create" && (
          // 결제 방식: 지출은 단건 · 매월 고정 · 할부, 수입은 단건 · 매월 고정.
          <SegmentedControl
            name={`${formId}-method`}
            legend="결제 방식"
            value={method}
            options={METHOD_OPTIONS[type]}
            onChange={handleMethodChange}
            disabled={isBusy}
          />
        )}

        {isInstallment && (
          <InstallmentMonthsField
            id={`${formId}-months`}
            monthsDigits={monthsDigits}
            error={errors.months}
            disabled={isBusy}
            onChange={(digits) => {
              setMonthsDigits(digits);
              clearError("months");
              if (errors.amount) clearError("amount");
            }}
          />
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
              {isInstallment ? "첫 결제일" : "날짜"}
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

        {isInstallment && (
          <InstallmentPreview
            amountDigits={amountDigits}
            monthsDigits={monthsDigits}
            startDate={date}
          />
        )}

        <CategoryField
          name={`${formId}-category`}
          categories={categories}
          value={categoryId}
          error={categories ? undefined : errors.category}
          disabled={isBusy}
          onChange={setCategory}
          onManage={() => openCategoryManager(type)}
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
      <div
        data-drawer-footer
        className="shrink-0 border-t border-line bg-canvas px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:px-6 lg:py-4"
      >
        <p
          role="alert"
          className={`${fieldErrorClassName} mb-3 whitespace-pre-line empty:hidden`}
        >
          {submitError ? submitError.message : ""}
        </p>

        {confirmingDelete && props.mode === "occurrence" ? (
          <div
            key="occurrence-delete"
            role="group"
            aria-labelledby={`${formId}-delete-title`}
            aria-describedby={`${formId}-delete-description`}
          >
            <p
              id={`${formId}-delete-title`}
              className="text-[14px] font-medium text-fg"
            >
              이 정기 내역을 어떻게 삭제할까요?
            </p>
            <p
              id={`${formId}-delete-description`}
              className="mt-1 text-[13px] leading-5 break-keep text-fg-secondary"
            >
              {isVirtualId(props.transaction.id)
                ? "‘이번 달만 건너뛰기’는 이번 달 내역만 숨겨요."
                : "‘이번 달만 건너뛰기’는 따로 수정해 저장한 이번 달 내역을 삭제해요."}
              <br />
              ‘정기 규칙 삭제’는 매월 반복을 없애서 지난 달의 예정 내역도 함께
              사라지고, 따로 수정해 저장한 달만 일반 내역으로 남아요.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSkipOccurrence}
                disabled={isBusy}
                className={`${secondaryButtonClassName} h-11 px-2 whitespace-nowrap lg:h-10`}
              >
                {skipOccurrenceMutation.isPending
                  ? "건너뛰는 중…"
                  : "이번 달만 건너뛰기"}
              </button>
              <button
                type="button"
                onClick={handleRemoveRule}
                disabled={isBusy}
                className={`${dangerButtonClassName} h-11 px-2 whitespace-nowrap lg:h-10`}
              >
                {removeRuleMutation.isPending ? "삭제 중…" : "정기 규칙 삭제"}
              </button>
              <button
                type="button"
                ref={cancelRef}
                onClick={cancelOccurrenceDelete}
                disabled={isBusy}
                className={`${secondaryButtonClassName} col-span-2 h-11 lg:h-10`}
              >
                취소
              </button>
            </div>
          </div>
        ) : confirmingDelete && props.mode !== "create" ? (
          <div className="flex items-center gap-2">
            <p className="flex-1 text-[13px] text-fg-secondary">
              {installment
                ? "이 회차 내역만 삭제할까요?"
                : "이 내역을 삭제할까요?"}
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
              className={`${dangerButtonClassName} h-11 lg:h-10`}
            >
              {removeTransactionMutation.isPending ? "삭제 중…" : "삭제"}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {props.mode !== "create" && (
              <button
                type="button"
                ref={occurrence ? triggerRef : undefined}
                onClick={() => setConfirmingDelete(true)}
                disabled={isBusy}
                className={dangerTextButtonClassName}
              >
                {installment ? "이 회차 삭제" : "삭제"}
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
                    : isInstallment
                      ? `할부 등록 (${Number(monthsDigits) || "–"}개월)`
                      : "추가"}
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
