"use client";

import { type FormEvent, useId, useRef, useState } from "react";
import { useTypeCategories } from "../../_features/categories/queries";
import { currentMonth } from "../../_features/recurring/api";
import {
  useCreateRecurringRule,
  useRemoveRecurringRule,
  useUpdateRecurringRule,
} from "../../_features/recurring/queries";
import type {
  RecurringRule,
  RecurringRuleInput,
} from "../../_features/recurring/types";
import type { TransactionType } from "../../_features/transactions/types";
import { useCategoryManager } from "../../_stores";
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
} from "../transactions/fields";
import { ruleName } from "./RecurringRuleList";
import {
  DayOfMonthField,
  MonthRangeFields,
  validateSchedule,
} from "./scheduleFields";

type FieldErrors = Partial<
  Record<"amount" | "startMonth" | "endMonth" | "category", string>
>;

type RecurringRuleFormProps =
  | { mode: "create"; onDone: () => void }
  | {
      mode: "edit";
      rule: RecurringRule;
      onDone: () => void;
      /** 규칙 삭제를 시작할 때. 목록에서 먼저 빠져도 끝날 때까지 폼을 유지하게 한다. */
      onRemoving: (rule: RecurringRule) => void;
    };

/** 정기 내역(반복 규칙) 추가·수정 폼. 수정일 때만 규칙을 지울 수 있다. */
export default function RecurringRuleForm(props: RecurringRuleFormProps) {
  const initial = props.mode === "edit" ? props.rule : null;
  const formId = useId();

  const [type, setType] = useState<TransactionType>(initial?.type ?? "expense");
  // 고른 카테고리 id. 빈 값이면 그 유형의 첫 카테고리를 쓴다(resolveCategoryId).
  const [category, setCategory] = useState<string>(initial?.categoryId ?? "");
  const { categories } = useTypeCategories(type);
  const categoryId = resolveCategoryId(category, categories);
  const openCategoryManager = useCategoryManager((state) => state.open);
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
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const { triggerRef, cancelRef } = useConfirmFocus(confirmingDelete);

  const createMutation = useCreateRecurringRule();
  const updateMutation = useUpdateRecurringRule();
  const mutation = props.mode === "create" ? createMutation : updateMutation;
  const removeMutation = useRemoveRecurringRule();
  // isPending이 화면에 반영되기 전에 들어온 두 번째 클릭(더블클릭)을 막는다.
  const isRemoving = useRef(false);
  const isBusy = mutation.isPending || removeMutation.isPending;
  // 삭제를 확인하는 동안에는 앞서 실패한 저장 오류 대신 삭제 오류만 보여 준다.
  const submitError = confirmingDelete ? removeMutation.error : mutation.error;

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    setCategory(initial && initial.type === next ? initial.categoryId : "");
  };

  const validate = (): FieldErrors => {
    return {
      amount: validateAmount(amountDigits),
      ...validateSchedule(startMonth, endMonth),
      category:
        categoryId === ""
          ? "카테고리를 불러오는 중이에요. 잠시 후 다시 시도해 주세요."
          : undefined,
    };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy || confirmingDelete) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalid = (
      ["amount", "startMonth", "endMonth", "category"] as const
    ).find((field) => nextErrors[field]);
    if (firstInvalid) {
      document.getElementById(`${formId}-${firstInvalid}`)?.focus();
      return;
    }

    const input: RecurringRuleInput = {
      type,
      categoryId,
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

  const handleRemove = async () => {
    if (props.mode !== "edit" || isBusy || isRemoving.current) return;
    isRemoving.current = true;
    props.onRemoving(props.rule);
    try {
      await removeMutation.mutateAsync(props.rule.id);
      props.onDone();
    } catch {
      // 에러 메시지는 아래 alert로 표시한다.
    } finally {
      isRemoving.current = false;
    }
  };

  const cancelDelete = () => {
    removeMutation.reset();
    setConfirmingDelete(false);
  };

  const clearError = (field: keyof FieldErrors) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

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

        <DayOfMonthField
          id={`${formId}-day`}
          value={dayOfMonth}
          disabled={isBusy}
          onChange={setDayOfMonth}
        />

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
            placeholder={type === "income" ? "예: 월급" : "예: 인터넷 요금"}
            value={memo}
            onChange={(event) => setMemo(event.target.value)}
            disabled={isBusy}
            className={inputClassName}
          />
        </div>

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

        {props.mode === "edit" && (
          <p className="border-t border-line-subtle pt-4 text-[12px] leading-5 text-fg-muted">
            저장하면 따로 수정하거나 건너뛰지 않은 모든 달(지난 달 포함)에 바로
            적용돼요. 특정 달만 바꾸려면 달력에서 그 날의 내역을 눌러 주세요.
          </p>
        )}
      </div>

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
        {confirmingDelete && props.mode === "edit" ? (
          <div
            key="rule-delete"
            role="group"
            aria-labelledby={`${formId}-delete-title`}
            aria-describedby={`${formId}-delete-description`}
          >
            <p
              id={`${formId}-delete-title`}
              className="text-[14px] font-medium wrap-anywhere text-fg"
            >
              ‘{ruleName(props.rule)}’ 정기 규칙을 삭제할까요?
            </p>
            <p
              id={`${formId}-delete-description`}
              className="mt-1 text-[13px] leading-5 break-keep text-fg-secondary"
            >
              매월 자동 반영이 없어지고 지난 달의 예정 내역도 함께 사라져요.
              따로 수정해 저장한 달은 일반 내역으로 남아요.
            </p>
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                ref={cancelRef}
                onClick={cancelDelete}
                disabled={isBusy}
                className={`${secondaryButtonClassName} h-11 flex-1 lg:h-10 lg:flex-none`}
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleRemove}
                disabled={isBusy}
                className={`${dangerButtonClassName} h-11 min-w-[8rem] flex-1 whitespace-nowrap lg:h-10 lg:flex-none`}
              >
                {removeMutation.isPending ? "삭제 중…" : "정기 규칙 삭제"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {props.mode === "edit" && (
              <button
                type="button"
                ref={triggerRef}
                onClick={() => setConfirmingDelete(true)}
                disabled={isBusy}
                className={dangerTextButtonClassName}
              >
                정기 규칙 삭제
              </button>
            )}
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
        )}
      </div>
    </form>
  );
}
