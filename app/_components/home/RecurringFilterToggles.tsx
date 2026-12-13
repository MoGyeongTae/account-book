"use client";

import {
  setRecurringFilter,
  useRecurringFilters,
} from "../../_features/recurring/useRecurringFilters";
import { SwitchTrack } from "../ui/Switch";

function FilterSwitch({
  label,
  title,
  checked,
  onToggle,
  className,
}: {
  label: string;
  title: string;
  checked: boolean;
  onToggle: () => void;
  className: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      title={title}
      className={`inline-flex shrink-0 items-center gap-2 rounded-md px-2 text-[12px] font-medium whitespace-nowrap text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none md:text-[13px] ${className}`}
    >
      {label}
      <SwitchTrack checked={checked} />
    </button>
  );
}

/**
 * '고정 지출 포함' · '고정 수입 포함'. 끄면 그 유형의 정기 내역(지난 날·오늘·예정, 한 달만 수정한 것 포함)을
 * 지출·수입·잔액·예산·카테고리·선택일 합계에서 뺀다. 캘린더와 선택일 내역에는 흐리게 남는다.
 */
export default function RecurringFilterToggles({
  buttonClassName,
}: {
  /** 버튼 높이 등 화면 폭별 크기 */
  buttonClassName: string;
}) {
  const { includeRecurringExpense, includeRecurringIncome } =
    useRecurringFilters();

  return (
    <div className="-mr-2 flex items-center gap-1">
      <FilterSwitch
        label="고정 지출 포함"
        title="정기 지출을 합계에 포함"
        checked={includeRecurringExpense}
        onToggle={() =>
          setRecurringFilter(
            "includeRecurringExpense",
            !includeRecurringExpense,
          )
        }
        className={buttonClassName}
      />
      <FilterSwitch
        label="고정 수입 포함"
        title="정기 수입을 합계에 포함"
        checked={includeRecurringIncome}
        onToggle={() =>
          setRecurringFilter("includeRecurringIncome", !includeRecurringIncome)
        }
        className={buttonClassName}
      />
    </div>
  );
}
