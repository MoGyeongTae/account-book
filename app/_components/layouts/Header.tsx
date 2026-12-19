"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLogout, useMe } from "../../_features/auth/queries";
import { useAccessToken } from "../../_features/auth/useAccessToken";
import { isApiEnabled } from "../../_lib/apiClient";
import { normalizePathname } from "../../_lib/pathname";
import { useIsClient } from "../../_lib/useIsClient";
import {
  useAppStore,
  useCalendarView,
  useRecurringDrawer,
  useTransactionDrawer,
} from "../../_stores";
import ThemeToggle from "../theme/ThemeToggle";
import MonthStepper from "../ui/MonthStepper";

function MonthNavigation() {
  const { viewMonth, cycleStartDay, period } = useCalendarView();
  const shiftMonth = useAppStore((state) => state.shiftMonth);
  const goToday = useAppStore((state) => state.goToday);

  return (
    <MonthStepper
      month={viewMonth}
      cycleStartDay={cycleStartDay}
      period={period}
      onShift={shiftMonth}
      onToday={goToday}
    />
  );
}

/** 캘린더(/) · 내역(/history) · 통계(/stats) 탭. 1px 톤의 평평한 탭이고 390px에서도 한 줄이다. */
const TABS = [
  { href: "/", label: "캘린더" },
  { href: "/history", label: "내역" },
  { href: "/stats", label: "통계" },
] as const;

function NavTabs({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="화면" className="flex items-center lg:gap-0.5">
      {TABS.map((tab) => {
        const isActive = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`inline-flex h-8 items-center rounded-md px-2 text-[14px] lg:px-2.5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg ${
              isActive
                ? "bg-surface font-semibold text-fg ring-1 ring-line ring-inset"
                : "font-medium text-fg-muted hover:bg-surface-hover hover:text-fg"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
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
  "inline-flex h-10 shrink-0 items-center rounded-md px-2 text-[13px] lg:px-2.5 font-medium whitespace-nowrap text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-50 lg:h-8";

function LoginLink() {
  return (
    <Link href="/login" className={textButtonClassName}>
      로그인
    </Link>
  );
}

/** 정기 내역(반복 규칙)·무이자 할부 관리 시트를 연다. 실연동 모드에서는 로그인했을 때만 보인다. */
function RecurringButton() {
  const token = useAccessToken();
  const open = useRecurringDrawer((state) => state.open);
  if (isApiEnabled && !token) return null;

  return (
    <button
      type="button"
      onClick={() => open()}
      aria-haspopup="dialog"
      className={textButtonClassName}
    >
      정기 · 할부
    </button>
  );
}

/**
 * 실연동 모드의 계정 영역: 로그인했으면 이메일과 로그아웃, 아니면 로그인 링크.
 * 이메일은 lg 이상에서만 보인다. 그보다 좁으면 탭·월 이동과 함께 한 줄에 둘 자리가 없어서
 * 로그아웃 버튼의 title로만 알려 준다.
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
          className="hidden max-w-[16rem] min-w-0 truncate px-1 text-[13px] text-fg-secondary lg:block"
        >
          <span className="sr-only">로그인 계정 </span>
          {email}
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="mx-1 hidden h-3.5 w-20 shrink lg:block animate-pulse rounded bg-surface-hover motion-reduce:animate-none"
        />
      )}
      <button
        type="button"
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
        title={email ? `${email} 로그아웃` : undefined}
        className={textButtonClassName}
      >
        {logout.isPending ? "로그아웃 중…" : "로그아웃"}
      </button>
    </div>
  );
}

export default function Header() {
  // trailingSlash 정적 export에서는 `/stats/`로 들어오므로 정규화해서 비교한다.
  const pathname = normalizePathname(usePathname());
  const isHome = pathname === "/";
  const isHistory = pathname === "/history";
  // 정기 · 할부와 내역 추가 시트를 띄우는 화면
  const hasDrawers = isHome || isHistory;
  const isLogin = pathname === "/login";
  // 달 이동은 '오늘'에 따라 바뀌므로 정적 HTML(빌드 시점)에는 그리지 않고 마운트 뒤에 그린다.
  const isClient = useIsClient();

  return (
    <header className="sticky top-0 z-40 shrink-0 border-b border-line bg-canvas">
      {/* border-b 포함 3.5rem. 데스크톱 홈 높이 계산(100dvh - 3.5rem)과 맞춘다. */}
      <div className="flex h-[calc(3.5rem-1px)] items-center justify-between gap-2 px-4 md:px-5 lg:gap-4">
        <div className="flex shrink-0 items-center gap-2 md:gap-2.5 lg:gap-6">
          {/* 390px 미만에서는 탭 3개와 계정 버튼이 한 줄에 들어가도록 로고를 뺀다(홈은 캘린더 탭). */}
          <Link
            href="/"
            className={`text-[17px] font-bold tracking-tight text-fg ${isLogin ? "" : "max-[24.3rem]:hidden"}`}
          >
            가계부
          </Link>
          {!isLogin && <NavTabs pathname={pathname} />}
          {isHome && isClient && (
            <div className="hidden md:block">
              <MonthNavigation />
            </div>
          )}
        </div>
        <div className="-mr-1.5 flex min-w-0 items-center gap-0.5 md:mr-0 md:gap-1 lg:gap-2">
          {hasDrawers && <RecurringButton />}
          {isApiEnabled ? (
            <AccountArea isLogin={isLogin} />
          ) : (
            !isLogin && <LoginLink />
          )}
          <ThemeToggle />
          {hasDrawers && (
            <div className="hidden md:block">
              <AddTransactionButton />
            </div>
          )}
        </div>
      </div>

      {/* 모바일 2줄: 홈은 월 이동 · 오늘, 내역은 화면 이름 | + 내역 추가 */}
      {hasDrawers && (
        <div className="flex h-13 items-center justify-between gap-2 px-2 pr-4 md:hidden">
          {isHistory ? (
            <span aria-hidden="true" className="px-2 text-[15px] font-semibold">
              거래 내역
            </span>
          ) : isClient ? (
            <MonthNavigation />
          ) : (
            <span />
          )}
          <AddTransactionButton />
        </div>
      )}
    </header>
  );
}
