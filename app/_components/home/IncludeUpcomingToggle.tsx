"use client";

import {
  setIncludeUpcoming,
  useIncludeUpcoming,
} from "../../_features/recurring/useIncludeUpcoming";
import { SwitchTrack } from "../ui/Switch";

/**
 * '예정 포함' 스위치. 켜면 오늘 이후의 정기 내역 예정 항목까지 지출·수입·잔액·예산·카테고리에 더한다.
 * 꺼도 캘린더와 선택일 내역에는 흐리게 보인다.
 */
export default function IncludeUpcomingToggle({
  className = "",
}: {
  className?: string;
}) {
  const includeUpcoming = useIncludeUpcoming();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={includeUpcoming}
      onClick={() => setIncludeUpcoming(!includeUpcoming)}
      title="오늘 이후의 정기 내역을 합계에 포함"
      className={`-mr-2 inline-flex shrink-0 items-center gap-2 rounded-md px-2 text-[12px] font-medium whitespace-nowrap text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg motion-reduce:transition-none md:text-[13px] ${className}`}
    >
      예정 포함
      <SwitchTrack checked={includeUpcoming} />
    </button>
  );
}
