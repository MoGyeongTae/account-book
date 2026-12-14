import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import type { Metadata } from "next";
import { connection } from "next/server";
import { RequireAuth } from "../_components/auth/AuthGate";
import StatsWorkspace from "../_components/stats/StatsWorkspace";
import { budgetSettingsQuery } from "../_features/budgets/queries";
import { DEFAULT_RECURRING_FILTERS } from "../_features/recurring/filters";
import { summaryTrendQuery } from "../_features/stats/queries";
import { TREND_MONTHS } from "../_features/stats/types";
import { isApiEnabled } from "../_lib/apiClient";
import { getToday, toMonthKey } from "../_lib/date";

export const metadata: Metadata = {
  title: "통계 · 가계부",
};

export default async function StatsPage() {
  // '오늘'이 빌드 시점에 고정되지 않도록 요청마다 렌더한다.
  await connection();

  const queryClient = new QueryClient();
  // 홈과 같이 목업 모드만 서버에서 미리 받는다(실연동 토큰은 브라우저에만 있다).
  if (!isApiEnabled) {
    await Promise.all([
      queryClient.prefetchQuery(budgetSettingsQuery()),
      // '고정 지출/수입 포함' 기본값(켬). 끈 사용자는 하이드레이션 뒤 다시 받는다.
      queryClient.prefetchQuery(
        summaryTrendQuery(
          toMonthKey(getToday()),
          TREND_MONTHS,
          DEFAULT_RECURRING_FILTERS,
        ),
      ),
    ]);
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <RequireAuth>
        <StatsWorkspace />
      </RequireAuth>
    </HydrationBoundary>
  );
}
