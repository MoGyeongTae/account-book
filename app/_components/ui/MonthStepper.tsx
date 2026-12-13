import {
  formatPeriod,
  type BudgetPeriod,
} from "../../_features/budgets/period";
import { formatMonthLabel } from "../../_lib/date";

// 모바일·태블릿은 터치 영역 40px, 데스크톱(lg 이상)은 32px.
const iconButtonClassName =
  "inline-flex size-10 items-center justify-center rounded-md text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg lg:size-8";

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
      aria-hidden="true"
    >
      <path d={direction === "left" ? "M12 5l-5 5 5 5" : "M8 5l5 5-5 5"} />
    </svg>
  );
}

/**
 * "< YYYY년 M월 >  오늘". 홈 헤더와 통계 화면이 같이 쓴다.
 * 예산 시작일이 1이 아니면 그 달의 예산 기간(요약·예산 집계 범위)을 달 아래에 작게 붙인다.
 */
export default function MonthStepper({
  month,
  cycleStartDay,
  period,
  onShift,
  onToday,
}: {
  month: string;
  cycleStartDay: number;
  period: BudgetPeriod;
  onShift: (delta: number) => void;
  onToday: () => void;
}) {
  return (
    <div className="flex items-center gap-0.5 md:gap-1">
      <button
        type="button"
        onClick={() => onShift(-1)}
        aria-label="이전 달"
        className={iconButtonClassName}
      >
        <Chevron direction="left" />
      </button>
      <div
        aria-live="polite"
        className="flex min-w-[5.75rem] flex-col items-center md:min-w-[6.75rem]"
      >
        <h1 className="text-[15px] leading-5 font-semibold whitespace-nowrap tabular-nums">
          {formatMonthLabel(month)}
        </h1>
        {cycleStartDay > 1 && (
          <p className="text-[11px] leading-3.5 whitespace-nowrap text-fg-muted tabular-nums">
            <span className="sr-only">예산 기간 </span>
            {formatPeriod(period)}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onShift(1)}
        aria-label="다음 달"
        className={iconButtonClassName}
      >
        <Chevron direction="right" />
      </button>
      <button
        type="button"
        onClick={onToday}
        className="ml-1.5 inline-flex h-10 items-center rounded-md border border-line px-3 text-[13px] whitespace-nowrap md:ml-2 lg:h-8 font-medium text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
      >
        오늘
      </button>
    </div>
  );
}
