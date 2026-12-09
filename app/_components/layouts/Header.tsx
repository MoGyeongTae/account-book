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

const iconButtonClassName =
  "inline-flex size-8 items-center justify-center rounded-md text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg";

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
    <div className="flex items-center gap-1">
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
        className="min-w-[6.75rem] text-center text-[15px] font-semibold tabular-nums"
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
        className="ml-2 inline-flex h-8 items-center rounded-md border border-line px-3 text-[13px] font-medium text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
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
      className="inline-flex h-8 items-center gap-1 rounded-md bg-cta px-3.5 text-[13px] font-semibold text-cta-fg transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
    >
      <span aria-hidden="true">+</span> 내역 추가
    </button>
  );
}

export default function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isLogin = pathname === "/login";

  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-canvas px-5">
      <div className="flex items-center gap-8">
        <Link href="/" className="text-[17px] font-bold tracking-tight text-fg">
          가계부
        </Link>
        {isHome && <MonthNavigation />}
      </div>
      <div className="flex items-center gap-2">
        {!isLogin && (
          <Link
            href="/login"
            className="inline-flex h-8 items-center rounded-md px-2.5 text-[13px] font-medium text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
          >
            로그인
          </Link>
        )}
        <ThemeToggle />
        {isHome && <AddTransactionButton />}
      </div>
    </header>
  );
}
