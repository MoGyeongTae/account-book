"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatMonthLabel } from "../../_lib/date";
import {
  useAppStore,
  useCalendarView,
  useTransactionDrawer,
} from "../../_stores";
import ThemeToggle from "../theme/ThemeToggle";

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

function MonthNavigation() {
  const { viewMonth } = useCalendarView();
  const shiftMonth = useAppStore((state) => state.shiftMonth);
  const goToday = useAppStore((state) => state.goToday);

  return (
    <div className="flex items-center gap-0.5 md:gap-1">
      <button
        type="button"
        onClick={() => shiftMonth(-1)}
        aria-label="이전 달"
        className={iconButtonClassName}
      >
        <Chevron direction="left" />
      </button>
      <h1
        aria-live="polite"
        className="min-w-[5.75rem] text-center text-[15px] font-semibold whitespace-nowrap tabular-nums md:min-w-[6.75rem]"
      >
        {formatMonthLabel(viewMonth)}
      </h1>
      <button
        type="button"
        onClick={() => shiftMonth(1)}
        aria-label="다음 달"
        className={iconButtonClassName}
      >
        <Chevron direction="right" />
      </button>
      <button
        type="button"
        onClick={goToday}
        className="ml-1.5 inline-flex h-10 items-center rounded-md border border-line px-3 text-[13px] whitespace-nowrap md:ml-2 lg:h-8 font-medium text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
      >
        오늘
      </button>
    </div>
  );
}

function AddTransactionButton() {
  const { selectedDate } = useCalendarView();
  const openCreate = useTransactionDrawer((state) => state.openCreate);

  return (
    <button
      type="button"
      onClick={() => openCreate(selectedDate)}
      className="inline-flex h-10 items-center gap-1 rounded-md bg-cta px-3.5 text-[13px] whitespace-nowrap lg:h-8 font-semibold text-cta-fg transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
    >
      <span aria-hidden="true">+</span>
      {/* 아주 좁은 화면(360px 미만)에서는 '추가'만 남긴다. */}
      <span className="max-[22.5rem]:sr-only">내역</span> 추가
    </button>
  );
}

export default function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isLogin = pathname === "/login";

  return (
    <header className="sticky top-0 z-40 shrink-0 border-b border-line bg-canvas">
      {/* border-b 포함 3.5rem. 데스크톱 홈 높이 계산(100dvh - 3.5rem)과 맞춘다. */}
      <div className="flex h-[calc(3.5rem-1px)] items-center justify-between gap-4 px-4 md:px-5">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="text-[17px] font-bold tracking-tight text-fg"
          >
            가계부
          </Link>
          {isHome && (
            <div className="hidden md:block">
              <MonthNavigation />
            </div>
          )}
        </div>
        <div className="-mr-1.5 flex items-center gap-1 md:mr-0 md:gap-2">
          {!isLogin && (
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-md px-2.5 text-[13px] font-medium text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg lg:h-8"
            >
              로그인
            </Link>
          )}
          <ThemeToggle />
          {isHome && (
            <div className="hidden md:block">
              <AddTransactionButton />
            </div>
          )}
        </div>
      </div>

      {/* 모바일 2줄: 월 이동 · 오늘 · + 내역 추가 */}
      {isHome && (
        <div className="flex h-13 items-center justify-between gap-2 px-2 pr-4 md:hidden">
          <MonthNavigation />
          <AddTransactionButton />
        </div>
      )}
    </header>
  );
}
