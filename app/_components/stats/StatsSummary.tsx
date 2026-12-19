import type { TrendMonth } from "../../_features/stats/types";
import { formatSignedWon, formatWon } from "../../_lib/format";
import { LoadingLabel, Skeleton } from "../ui/Skeleton";
import {
  type ChipTone,
  chipToneClassName,
  formatChangeRate,
  formatRate,
  panelClassName,
} from "./format";

function Chip({ tone, children }: { tone: ChipTone; children: string }) {
  return (
    <span
      className={`inline-flex h-5 shrink-0 items-center rounded-md px-1.5 text-[11.5px] font-semibold tabular-nums ${chipToneClassName[tone]}`}
    >
      {children}
    </span>
  );
}

type Detail = { chip?: { tone: ChipTone; text: string }; text: string };

/** 1px 카드 한 칸. 통계와 내역 화면이 같이 쓴다. */
export function Kpi({
  label,
  value,
  valueClassName = "text-fg",
  compact = false,
  detail,
}: {
  label: string;
  /** undefined면 불러오는 중 */
  value: string | undefined;
  valueClassName?: string;
  /** 모바일 2열처럼 칸이 좁을 때 md 미만에서 숫자와 여백을 줄인다. */
  compact?: boolean;
  detail: Detail | undefined;
}) {
  return (
    <div
      className={`${panelClassName} flex min-w-0 flex-col gap-1.5 ${compact ? "p-3 md:p-4" : "p-4"}`}
    >
      <dt className="text-[13px] text-fg-secondary">{label}</dt>
      {value === undefined || detail === undefined ? (
        <dd className="flex flex-col gap-2 py-0.5">
          <Skeleton className="h-7 w-32 max-w-full" />
          <Skeleton className="h-4 w-40 max-w-full" />
          <LoadingLabel />
        </dd>
      ) : (
        <>
          <dd
            title={value}
            className={`truncate ${compact ? "text-[18px] md:text-[22px]" : "text-[22px]"} leading-8 font-semibold tracking-tight whitespace-nowrap tabular-nums ${valueClassName}`}
          >
            {value}
          </dd>
          <dd className="flex min-w-0 items-center gap-1.5 text-[12px] leading-5 text-fg-secondary tabular-nums">
            {detail.chip && (
              <Chip tone={detail.chip.tone}>{detail.chip.text}</Chip>
            )}
            <span className="truncate">{detail.text}</span>
          </dd>
        </>
      )}
    </div>
  );
}

/**
 * 지난달 대비 칩 + 증감 금액. increaseIsGood: 수입은 늘면 좋고, 지출은 줄면 좋다.
 *   previous 없음(창의 첫 달)  칩 없이 "이전 달 비교 없음"
 *   지난달 0                    칩 없이 "지난달 0원 → +X원"
 */
function changeDetail(
  current: number,
  previous: number | undefined,
  increaseIsGood: boolean,
): Detail {
  if (previous === undefined) return { text: "이전 달 비교 없음" };
  const delta = current - previous;
  if (delta === 0)
    return { chip: { tone: "neutral", text: "0%" }, text: "지난달과 같음" };
  const rate = formatChangeRate(current, previous);
  if (rate === null) return { text: `지난달 0원 → ${formatSignedWon(delta)}` };
  const tone: ChipTone = delta > 0 === increaseIsGood ? "good" : "bad";
  return {
    chip: { tone, text: rate },
    text: `지난달 대비 ${formatSignedWon(delta)}`,
  };
}

/** 선택한 달 지출과 최근 6개월 월평균의 비교 */
function averageDetail(expense: number, average: number): Detail {
  if (average === 0 && expense === 0) return { text: "최근 지출 없음" };
  const diff = expense - average;
  if (diff <= 0) {
    return {
      chip: { tone: "good", text: "평균 이하" },
      text: diff === 0 ? "평균과 같음" : `${formatWon(-diff)} 적게 씀`,
    };
  }
  return {
    chip: { tone: "bad", text: "평균 초과" },
    text: `${formatWon(diff)} 더 씀`,
  };
}

/** 선택한 달 KPI 4칸: 지출 · 수입 · 합산 · 6개월 월평균 지출 */
export default function StatsSummary({
  monthLabel,
  months,
  current,
  previous,
  averageExpense,
}: {
  monthLabel: string;
  months: number;
  current: TrendMonth | undefined;
  /** 창 안의 이전 달. 창의 첫 달이면 undefined */
  previous: TrendMonth | undefined;
  /** 창 전체 월평균 지출. undefined면 불러오는 중 */
  averageExpense: number | undefined;
}) {
  const balance = current?.balance ?? 0;

  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Kpi
        label={`${monthLabel} 지출`}
        value={current && formatWon(current.expense)}
        valueClassName="text-expense"
        detail={
          current && changeDetail(current.expense, previous?.expense, false)
        }
      />
      <Kpi
        label={`${monthLabel} 수입`}
        value={current && formatWon(current.income)}
        valueClassName="text-income"
        detail={current && changeDetail(current.income, previous?.income, true)}
      />
      <Kpi
        label={`${monthLabel} 합산`}
        value={current && formatSignedWon(balance)}
        valueClassName={balance < 0 ? "text-danger" : "text-fg"}
        detail={
          current && {
            text:
              current.income > 0
                ? `저축률 ${formatRate(balance / current.income)}`
                : "수입 없음",
          }
        }
      />
      <Kpi
        label={`${months}개월 월평균 지출`}
        value={
          averageExpense === undefined ? undefined : formatWon(averageExpense)
        }
        detail={
          current && averageExpense !== undefined
            ? averageDetail(current.expense, averageExpense)
            : undefined
        }
      />
    </dl>
  );
}
