"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLogout, useMe } from "../../_features/auth/queries";
import { useAccessToken } from "../../_features/auth/useAccessToken";
import { formatPeriod } from "../../_features/budgets/period";
import { isApiEnabled } from "../../_lib/apiClient";
import { formatMonthLabel } from "../../_lib/date";
import {
  useAppStore,
  useCalendarView,
  useRecurringDrawer,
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
  const { viewMonth, cycleStartDay, period } = useCalendarView();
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
      {/* 시작일이 1이 아니면 이 달의 예산 기간(요약·예산 집계 범위)을 달 아래에 작게 붙인다. */}
      <div
        aria-live="polite"
        className="flex min-w-[5.75rem] flex-col items-center md:min-w-[6.75rem]"
      >
        <h1 className="text-[15px] leading-5 font-semibold whitespace-nowrap tabular-nums">
          {formatMonthLabel(viewMonth)}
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

const textButtonClassName =
  "inline-flex h-10 shrink-0 items-center rounded-md px-2.5 text-[13px] font-medium whitespace-nowrap text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-50 lg:h-8";

function LoginLink() {
  return (
    <Link href="/login" className={textButtonClassName}>
      로그인
    </Link>
  );
}

/** 정기 내역(반복 규칙) 관리 시트를 연다. 실연동 모드에서는 로그인했을 때만 보인다. */
function RecurringButton() {
  const token = useAccessToken();
  const open = useRecurringDrawer((state) => state.open);
  if (isApiEnabled && !token) return null;

  return (
    <button
      type="button"
      onClick={open}
      aria-haspopup="dialog"
      className={textButtonClassName}
    >
      정기 내역
    </button>
  );
}

/**
 * 실연동 모드의 계정 영역: 로그인했으면 이메일과 로그아웃, 아니면 로그인 링크.
 * 이메일은 좁은 화면에서 말줄임으로 줄여 헤더가 넘치지 않게 한다.
 */
function AccountArea({ isLogin }: { isLogin: boolean }) {
  const token = useAccessToken();
  const me = useMe();
  const logout = useLogout();

  // 하이드레이션 전에는 아무것도 그리지 않아 로그인 링크가 잠깐 보였다 사라지지 않게 한다.
  if (token === undefined) return null;
  if (!token) return isLogin ? null : <LoginLink />;

  const email = me.data?.email;
  return (
    <div className="flex min-w-0 items-center gap-0.5 md:gap-1">
      {email ? (
        <span
          title={email}
          className="max-w-[7.5rem] min-w-0 truncate px-1 text-[13px] text-fg-secondary sm:max-w-[12rem] lg:max-w-[16rem]"
        >
          <span className="sr-only">로그인 계정 </span>
          {email}
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="mx-1 h-3.5 w-20 shrink animate-pulse rounded bg-surface-hover motion-reduce:animate-none"
        />
      )}
      <button
        type="button"
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
        className={textButtonClassName}
      >
        {logout.isPending ? "로그아웃 중…" : "로그아웃"}
      </button>
    </div>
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
        <div className="flex shrink-0 items-center gap-8">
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
        <div className="-mr-1.5 flex min-w-0 items-center gap-1 md:mr-0 md:gap-2">
          {isHome && <RecurringButton />}
          {isApiEnabled ? (
            <AccountArea isLogin={isLogin} />
          ) : (
            !isLogin && <LoginLink />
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
