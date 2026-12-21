"use client";

import {
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  CATEGORY_COLORS,
  type CategoryColor,
  categoryColor,
  categoryDotClassName,
  getCategoryColor,
  isCategoryColor,
  pickUnusedColor,
} from "../../_constants/categoryColors";
import {
  useCategories,
  useCreateCategory,
  useRemoveCategory,
  useReorderCategories,
  useUpdateCategory,
} from "../../_features/categories/queries";
import {
  CATEGORY_COUNT_MAX,
  CATEGORY_COUNT_MIN,
  CATEGORY_NAME_MAX_LENGTH,
  type Category,
  categoryNameLength,
  validateCategoryName,
} from "../../_features/categories/types";
import type { TransactionType } from "../../_features/transactions/types";
import { useCategoryManager } from "../../_stores";
import { LoadingLabel, Skeleton } from "../ui/Skeleton";
import {
  fieldErrorClassName,
  inputClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "../ui/styles";
import { useDialogFocus } from "../ui/useDialogFocus";

const TYPE_LABEL: Record<TransactionType, string> = {
  expense: "지출",
  income: "수입",
};
const TYPES = ["expense", "income"] as const;

const iconButtonClassName =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-md text-fg-muted transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg disabled:pointer-events-none disabled:opacity-35 motion-reduce:transition-none lg:size-8";

const smallPrimaryClassName = `${primaryButtonClassName} h-10 lg:h-8 lg:px-3 lg:text-[13px]`;
const smallSecondaryClassName = `${secondaryButtonClassName} h-10 lg:h-8 lg:px-3 lg:text-[13px]`;
const smallDangerClassName =
  "inline-flex h-10 items-center justify-center rounded-lg bg-danger px-4 text-[14px] font-semibold text-canvas transition-opacity duration-[180ms] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:opacity-50 motion-reduce:transition-none lg:h-8 lg:px-3 lg:text-[13px]";

/** 한 번에 하나의 인라인 편집기만 연다. */
type Editor =
  | { kind: "add" }
  | { kind: "edit"; id: string }
  | { kind: "delete"; id: string }
  | null;

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-3.5"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/** 지출·수입마다 다른 기본 색(아직 안 쓴 첫 프리셋) */
function defaultColor(siblings: readonly Category[]): CategoryColor {
  return pickUnusedColor(siblings.map((item) => item.color));
}

// ── 색상 피커 ──
function ColorPicker({
  name,
  value,
  usedColors,
  disabled,
  onChange,
}: {
  name: string;
  value: CategoryColor;
  /** 같은 유형의 다른 카테고리가 쓰는 색(작은 점으로 표시) */
  usedColors: ReadonlySet<string>;
  disabled: boolean;
  onChange: (color: CategoryColor) => void;
}) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-1.5 text-[12px] font-medium text-fg-secondary">
        색상
      </legend>
      <div className="flex flex-wrap gap-1">
        {CATEGORY_COLORS.map((color) => {
          const isUsed = usedColors.has(color);
          return (
            <label
              key={color}
              title={`${categoryColor[color].label}${isUsed ? " (사용 중)" : ""}`}
              className="relative grid size-9 place-items-center rounded-full ring-fg transition-shadow duration-[180ms] has-checked:ring-[1.5px] has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-fg motion-reduce:transition-none lg:size-8"
            >
              <input
                type="radio"
                name={name}
                value={color}
                checked={value === color}
                onChange={() => onChange(color)}
                aria-label={`${categoryColor[color].label}${isUsed ? ", 같은 유형에서 사용 중" : ""}`}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`size-5 rounded-full ${categoryColor[color].bgClass}`}
              />
              {isUsed && (
                <span
                  aria-hidden="true"
                  className="absolute right-0.5 bottom-0.5 size-1.5 rounded-full border border-canvas bg-fg-muted"
                />
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

// ── 인라인 추가·수정 폼 ──
function CategoryEditor({
  type,
  category,
  siblings,
  onCancel,
  onSaved,
}: {
  type: TransactionType;
  /** 없으면 추가 */
  category?: Category;
  siblings: readonly Category[];
  onCancel: () => void;
  onSaved: (id: string) => void;
}) {
  const formId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(category?.name ?? "");
  const [color, setColor] = useState<CategoryColor>(() =>
    category
      ? isCategoryColor(category.color)
        ? category.color
        : "slate"
      : defaultColor(siblings),
  );
  const [showErrors, setShowErrors] = useState(false);
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const mutation = category ? updateMutation : createMutation;
  const isBusy = mutation.isPending;
  const nameError = validateCategoryName(name, siblings, category?.id);
  const usedColors = new Set(
    siblings
      .filter((item) => item.id !== category?.id)
      .map((item) => item.color),
  );
  const length = categoryNameLength(name);

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: false });
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;
    setShowErrors(true);
    if (nameError) {
      inputRef.current?.focus();
      return;
    }
    try {
      if (category) {
        const patch: { name?: string; color?: CategoryColor } = {};
        if (name.trim() !== category.name) patch.name = name.trim();
        if (color !== category.color) patch.color = color;
        if (patch.name === undefined && patch.color === undefined) {
          onSaved(category.id);
          return;
        }
        await updateMutation.mutateAsync({ id: category.id, patch });
        onSaved(category.id);
      } else {
        const created = await createMutation.mutateAsync({
          type,
          name: name.trim(),
          color,
        });
        onSaved(created.id);
      }
    } catch {
      // 에러 메시지는 아래 alert로 표시한다.
    }
  };

  const errorId = `${formId}-name-error`;
  const visibleError = showErrors ? nameError : undefined;

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      onKeyDown={(event) => {
        // ESC는 시트를 닫지 않고 이 폼만 닫는다.
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          event.nativeEvent.stopImmediatePropagation();
          onCancel();
        }
      }}
      aria-busy={isBusy}
      aria-label={
        category ? `${category.name} 수정` : `${TYPE_LABEL[type]} 카테고리 추가`
      }
      className="flex flex-col gap-3 border-y border-line bg-surface px-3 py-3 -mx-3"
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between">
          <label
            htmlFor={`${formId}-name`}
            className="text-[12px] font-medium text-fg-secondary"
          >
            이름
          </label>
          <span
            className={`text-[11.5px] tabular-nums ${
              length > CATEGORY_NAME_MAX_LENGTH
                ? "text-danger"
                : "text-fg-muted"
            }`}
            aria-hidden="true"
          >
            {length}/{CATEGORY_NAME_MAX_LENGTH}
          </span>
        </div>
        <input
          ref={inputRef}
          id={`${formId}-name`}
          type="text"
          autoComplete="off"
          enterKeyHint="done"
          placeholder={type === "expense" ? "예: 카페" : "예: 상여금"}
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={visibleError ? true : undefined}
          aria-describedby={visibleError ? errorId : undefined}
          disabled={isBusy}
          className={`${inputClassName} bg-canvas`}
        />
        {visibleError && (
          <p id={errorId} className={fieldErrorClassName}>
            {visibleError}
          </p>
        )}
      </div>

      <ColorPicker
        name={`${formId}-color`}
        value={color}
        usedColors={usedColors}
        disabled={isBusy}
        onChange={setColor}
      />

      <p
        role="alert"
        className={`${fieldErrorClassName} whitespace-pre-line empty:hidden`}
      >
        {mutation.error ? mutation.error.message : ""}
      </p>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isBusy}
          className={smallSecondaryClassName}
        >
          취소
        </button>
        <button
          type="submit"
          disabled={isBusy}
          className={smallPrimaryClassName}
        >
          {isBusy ? "저장 중…" : category ? "저장" : "추가"}
        </button>
      </div>
    </form>
  );
}

// ── 인라인 삭제 확인 ──
function DeleteConfirm({
  category,
  siblings,
  onCancel,
  onDeleted,
}: {
  category: Category;
  siblings: readonly Category[];
  onCancel: () => void;
  onDeleted: () => void;
}) {
  const selectId = useId();
  const others = siblings.filter((item) => item.id !== category.id);
  const [replacementId, setReplacementId] = useState(others[0]?.id ?? "");
  const removeMutation = useRemoveCategory();
  const isBusy = removeMutation.isPending;
  const usage = category.usageCount;
  const isInUse = usage.total > 0;
  const cancelRef = useRef<HTMLButtonElement>(null);
  const effectiveReplacement = others.some((item) => item.id === replacementId)
    ? replacementId
    : (others[0]?.id ?? "");

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  const handleDelete = async () => {
    if (isBusy) return;
    try {
      await removeMutation.mutateAsync({
        id: category.id,
        replacementCategoryId: isInUse ? effectiveReplacement : undefined,
      });
      onDeleted();
    } catch {
      // 에러 메시지는 아래 alert로 표시한다.
    }
  };

  return (
    <div
      role="group"
      aria-label={`${category.name} 삭제 확인`}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          event.nativeEvent.stopImmediatePropagation();
          onCancel();
        }
      }}
      className="-mx-3 flex flex-col gap-3 border-y border-line bg-surface px-3 py-3"
    >
      {isInUse ? (
        <>
          <div className="text-[13px] leading-5 text-fg-secondary">
            <p>
              <span className="font-medium text-fg">‘{category.name}’</span>{" "}
              카테고리를 쓰는 항목이 있어요.
            </p>
            <p className="mt-1 text-[12.5px] text-fg-muted tabular-nums">
              거래 {usage.transactions}건 · 정기 {usage.recurringRules}건 · 할부{" "}
              {usage.installments}건
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={selectId}
              className="text-[12px] font-medium text-fg-secondary"
            >
              옮길 카테고리
            </label>
            <select
              id={selectId}
              value={effectiveReplacement}
              onChange={(event) => setReplacementId(event.target.value)}
              disabled={isBusy}
              className={`${inputClassName} bg-canvas`}
            >
              {others.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <p className="text-[12px] text-fg-muted">
              연결된 거래·정기·할부를 모두 옮긴 뒤 삭제해요.
            </p>
          </div>
        </>
      ) : (
        <p className="text-[13px] leading-5 text-fg-secondary">
          <span className="font-medium text-fg">‘{category.name}’</span>{" "}
          카테고리를 삭제할까요? 쓰는 내역이 없어 바로 삭제돼요.
        </p>
      )}

      <p
        role="alert"
        className={`${fieldErrorClassName} whitespace-pre-line empty:hidden`}
      >
        {removeMutation.error ? removeMutation.error.message : ""}
      </p>

      <div className="flex justify-end gap-2">
        <button
          ref={cancelRef}
          type="button"
          onClick={onCancel}
          disabled={isBusy}
          className={smallSecondaryClassName}
        >
          취소
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={isBusy || (isInUse && effectiveReplacement === "")}
          className={smallDangerClassName}
        >
          {isBusy ? "삭제 중…" : isInUse ? "옮기고 삭제" : "삭제"}
        </button>
      </div>
    </div>
  );
}

// ── 목록 행 ──
function CategoryRow({
  category,
  index,
  count,
  rowId,
  disabled,
  lastNoteId,
  onMove,
  onEdit,
  onDelete,
}: {
  category: Category;
  index: number;
  count: number;
  rowId: string;
  disabled: boolean;
  lastNoteId: string;
  onMove: (direction: -1 | 1) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isLast = count <= CATEGORY_COUNT_MIN;
  return (
    <div className="flex min-h-12 items-center gap-2.5 py-1">
      <span
        aria-hidden="true"
        className={`${categoryDotClassName} ${getCategoryColor(category.color).bgClass}`}
      />
      <span className="min-w-0 flex-1 truncate text-[14px] text-fg">
        {category.name}
      </span>
      <span
        className="shrink-0 text-[12px] text-fg-muted tabular-nums"
        aria-label={`사용 ${category.usageCount.total}건`}
      >
        {category.usageCount.total}건
      </span>
      <div className="-mr-1.5 flex shrink-0 items-center">
        <button
          id={`${rowId}-up`}
          type="button"
          onClick={() => onMove(-1)}
          disabled={disabled || index === 0}
          aria-label={`${category.name} 위로 이동`}
          className={iconButtonClassName}
        >
          <Icon>
            <path d="M8 12.5v-9M4.5 7L8 3.5 11.5 7" />
          </Icon>
        </button>
        <button
          id={`${rowId}-down`}
          type="button"
          onClick={() => onMove(1)}
          disabled={disabled || index === count - 1}
          aria-label={`${category.name} 아래로 이동`}
          className={iconButtonClassName}
        >
          <Icon>
            <path d="M8 3.5v9M4.5 9L8 12.5 11.5 9" />
          </Icon>
        </button>
        <button
          id={`${rowId}-edit`}
          type="button"
          onClick={onEdit}
          disabled={disabled}
          aria-label={`${category.name} 수정`}
          className={iconButtonClassName}
        >
          <Icon>
            <path d="M10.5 3.5l2 2L6 12H4v-2l6.5-6.5z" />
          </Icon>
        </button>
        <button
          id={`${rowId}-delete`}
          type="button"
          onClick={onDelete}
          disabled={disabled || isLast}
          aria-label={`${category.name} 삭제`}
          aria-describedby={isLast ? lastNoteId : undefined}
          className={`${iconButtonClassName} hover:text-danger`}
        >
          <Icon>
            <path d="M3.5 4.5h9M6.5 4.5V3h3v1.5M5 4.5l.6 8h4.8l.6-8" />
          </Icon>
        </button>
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div>
      <ul>
        {[0, 1, 2, 3, 4].map((key) => (
          <li
            key={key}
            className="flex min-h-12 items-center gap-2.5 border-b border-line-subtle py-1"
          >
            <Skeleton className="size-2.5 rounded-full" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="ml-auto h-3.5 w-8" />
            <Skeleton className="h-6 w-28" />
          </li>
        ))}
      </ul>
      <LoadingLabel label="카테고리 불러오는 중" />
    </div>
  );
}

// ── 본문 ──
function CategoryManager({ initialType }: { initialType: TransactionType }) {
  const baseId = useId();
  const query = useCategories();
  const reorderMutation = useReorderCategories();
  const [type, setType] = useState<TransactionType>(initialType);
  const [editor, setEditor] = useState<Editor>(null);
  /** 다음 렌더 뒤 포커스를 옮길 요소 id(순서 이동·편집 종료 뒤 제자리 유지) */
  const focusAfterRender = useRef<string | null>(null);
  const tabRefs = useRef<Record<TransactionType, HTMLButtonElement | null>>({
    expense: null,
    income: null,
  });

  const list = query.data;
  const max = list?.limits.max ?? CATEGORY_COUNT_MAX;
  const categories = list?.[type] ?? [];
  const count = categories.length;
  const isFull = count >= max;
  const rowId = (id: string) => `${baseId}-row-${id}`;
  const addButtonId = `${baseId}-add`;
  const lastNoteId = `${baseId}-last-note`;
  const panelId = `${baseId}-panel`;

  useEffect(() => {
    const target = focusAfterRender.current;
    if (!target) return;
    const element = document.getElementById(target);
    if (element && !(element as HTMLButtonElement).disabled) {
      focusAfterRender.current = null;
      element.focus({ preventScroll: false });
    }
  });

  const switchType = (next: TransactionType) => {
    setType(next);
    setEditor(null);
    reorderMutation.reset();
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = type === "expense" ? "income" : "expense";
    switchType(next);
    tabRefs.current[next]?.focus();
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= count) return;
    const ids = categories.map((item) => item.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    const movedId = categories[index].id;
    // 맨 위·아래에 닿아 그 방향 버튼이 꺼지면 반대 방향 버튼으로 포커스를 둔다.
    const reachedEdge = target === 0 || target === count - 1;
    focusAfterRender.current = `${rowId(movedId)}-${
      reachedEdge
        ? direction === -1
          ? "down"
          : "up"
        : direction === -1
          ? "up"
          : "down"
    }`;
    reorderMutation.mutate({ type, orderedIds: ids });
  };

  const closeEditor = (focusId: string) => {
    focusAfterRender.current = focusId;
    setEditor(null);
  };

  const busy = reorderMutation.isPending;

  return (
    <>
      <div
        role="tablist"
        aria-label="카테고리 유형"
        className="grid shrink-0 grid-cols-2 border-b border-line px-4 lg:px-6"
      >
        {TYPES.map((item) => {
          const isSelected = item === type;
          const itemCount = list?.[item].length;
          return (
            <button
              key={item}
              ref={(element) => {
                tabRefs.current[item] = element;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item}`}
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => switchType(item)}
              onKeyDown={handleTabKeyDown}
              className={`relative -mb-px flex h-11 items-center justify-center gap-1 border-b text-[14px] font-medium transition-colors duration-[180ms] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none ${
                isSelected
                  ? "border-fg text-fg"
                  : "border-transparent text-fg-muted hover:text-fg-secondary"
              }`}
            >
              {TYPE_LABEL[item]}
              <span
                className={`tabular-nums ${isSelected ? "text-fg-secondary" : "text-fg-muted"}`}
              >
                {itemCount === undefined ? "" : `(${itemCount}/${max})`}
              </span>
            </button>
          );
        })}
      </div>

      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${type}`}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 pt-2 pb-5 lg:px-6"
      >
        {query.isPending ? (
          <ListSkeleton />
        ) : query.isError ? (
          <div role="alert" className="py-6 text-[13px] text-danger">
            <p className="whitespace-pre-line">{query.error.message}</p>
            <button
              type="button"
              onClick={() => query.refetch()}
              className="mt-2 font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
            >
              다시 시도
            </button>
          </div>
        ) : (
          <>
            <p
              role="alert"
              className={`${fieldErrorClassName} mb-2 whitespace-pre-line empty:hidden`}
            >
              {reorderMutation.error ? reorderMutation.error.message : ""}
            </p>
            <ul aria-label={`${TYPE_LABEL[type]} 카테고리`}>
              {categories.map((category, index) => (
                <li key={category.id} className="border-b border-line-subtle">
                  {editor?.kind === "edit" && editor.id === category.id ? (
                    <CategoryEditor
                      type={type}
                      category={category}
                      siblings={categories}
                      onCancel={() => closeEditor(`${rowId(category.id)}-edit`)}
                      onSaved={() => closeEditor(`${rowId(category.id)}-edit`)}
                    />
                  ) : (
                    <CategoryRow
                      category={category}
                      index={index}
                      count={count}
                      rowId={rowId(category.id)}
                      disabled={busy || editor !== null}
                      lastNoteId={lastNoteId}
                      onMove={(direction) => move(index, direction)}
                      onEdit={() =>
                        setEditor({ kind: "edit", id: category.id })
                      }
                      onDelete={() =>
                        setEditor({ kind: "delete", id: category.id })
                      }
                    />
                  )}
                  {editor?.kind === "delete" && editor.id === category.id && (
                    <DeleteConfirm
                      category={category}
                      siblings={categories}
                      onCancel={() =>
                        closeEditor(`${rowId(category.id)}-delete`)
                      }
                      onDeleted={() => closeEditor(addButtonId)}
                    />
                  )}
                </li>
              ))}
            </ul>

            {editor?.kind === "add" ? (
              <div className="mt-3">
                <CategoryEditor
                  type={type}
                  siblings={categories}
                  onCancel={() => closeEditor(addButtonId)}
                  onSaved={(id) => closeEditor(`${rowId(id)}-edit`)}
                />
              </div>
            ) : (
              <button
                id={addButtonId}
                type="button"
                onClick={() => setEditor({ kind: "add" })}
                disabled={busy || isFull || editor !== null}
                aria-describedby={isFull ? `${baseId}-full-note` : undefined}
                className="-mx-2 mt-2 inline-flex h-10 items-center gap-1.5 self-start rounded-md px-2 text-[13px] font-medium text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:pointer-events-none disabled:opacity-45 motion-reduce:transition-none lg:h-8"
              >
                <Icon>
                  <path d="M8 3.5v9M3.5 8h9" />
                </Icon>
                {TYPE_LABEL[type]} 카테고리 추가
              </button>
            )}

            <div className="mt-3 flex flex-col gap-1 text-[12px] leading-[18px] text-fg-muted">
              {isFull && (
                <p id={`${baseId}-full-note`}>
                  카테고리는 유형마다 최대 {max}개까지 만들 수 있어요. 새로
                  추가하려면 하나를 삭제해 주세요.
                </p>
              )}
              {count <= CATEGORY_COUNT_MIN && (
                <p id={lastNoteId}>
                  카테고리는 유형마다 최소 {CATEGORY_COUNT_MIN}개가 필요해서
                  마지막 카테고리는 삭제할 수 없어요.
                </p>
              )}
              <p>
                건수는 이 카테고리를 쓰는 거래·정기·할부 수예요. 쓰는 카테고리를
                지우면 고른 카테고리로 옮겨져요.
              </p>
            </div>
          </>
        )}
      </div>
    </>
  );
}

/**
 * 카테고리 관리 드로어. 모바일·태블릿(lg 미만)은 하단 바텀 시트, 데스크톱은 우측 드로어.
 * 내역·정기 내역 시트 위에도 열리므로 그보다 한 층 위(z-[70])에 둔다.
 */
export default function CategoryManagerDrawer() {
  const isOpen = useCategoryManager((state) => state.isOpen);
  const session = useCategoryManager((state) => state.session);
  const initialType = useCategoryManager((state) => state.type);
  const close = useCategoryManager((state) => state.close);
  const panelRef = useRef<HTMLDivElement>(null);

  useDialogFocus(panelRef, isOpen, close, session);

  return (
    <div
      className={`fixed inset-0 z-[70] ${
        isOpen
          ? "visible"
          : "pointer-events-none invisible transition-[visibility] duration-200 motion-reduce:transition-none"
      }`}
      inert={!isOpen}
      aria-hidden={!isOpen}
    >
      <div
        aria-hidden="true"
        onClick={close}
        className={`absolute inset-0 bg-black/25 transition-opacity duration-200 ease-out motion-reduce:transition-none dark:bg-black/55 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-manager-title"
        className={`absolute inset-x-0 bottom-0 flex max-h-[calc(100dvh-2.5rem)] flex-col rounded-t-2xl border-t border-line bg-canvas pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] shadow-[0_-8px_24px_rgb(0_0_0/0.08)] transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none lg:inset-x-auto lg:inset-y-0 lg:right-0 lg:max-h-none lg:w-[420px] lg:max-w-full lg:rounded-none lg:border-t-0 lg:border-l lg:pl-0 lg:shadow-[-8px_0_24px_rgb(0_0_0/0.06)] dark:shadow-none ${
          isOpen
            ? "translate-y-0 lg:translate-x-0"
            : "translate-y-full lg:translate-x-full lg:translate-y-0"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 lg:px-6">
          <h2
            id="category-manager-title"
            className="text-[16px] font-semibold tracking-tight"
          >
            카테고리 관리
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="닫기"
            data-autofocus
            className="-mr-2 inline-flex size-10 items-center justify-center rounded-md text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none lg:size-8"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              className="size-4"
              aria-hidden="true"
            >
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>

        {session > 0 && (
          <CategoryManager key={session} initialType={initialType} />
        )}

        <div
          data-drawer-footer
          className="shrink-0 border-t border-line px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:px-6 lg:py-4"
        >
          <div className="flex items-center gap-3">
            <p className="flex-1 text-[12px] text-fg-muted">
              바꾼 내용은 바로 저장되고 모든 화면에 반영돼요.
            </p>
            <button
              type="button"
              onClick={close}
              className={`${secondaryButtonClassName} h-11 lg:h-10`}
            >
              완료
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
