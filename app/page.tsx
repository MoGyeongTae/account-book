import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { connection } from "next/server";
import { RequireAuth } from "./_components/auth/AuthGate";
import HomeWorkspace from "./_components/home/HomeWorkspace";
import { getMockCycleStartDay } from "./_features/budgets/mockSettings";
import { resolveBudgetPeriod } from "./_features/budgets/period";
import { DEFAULT_RECURRING_FILTERS } from "./_features/recurring/filters";
import {
  budgetSettingsQuery,
  monthBudgetQuery,
} from "./_features/budgets/queries";
import {
  monthSummaryQuery,
  rangeTransactionsQuery,
} from "./_features/transactions/queries";
import { isApiEnabled } from "./_lib/apiClient";
import { buildMonthGrid, getToday, toMonthKey, unionRange } from "./_lib/date";

export default async function Home() {
  // '오늘'이 빌드 시점에 고정되지 않도록 요청마다 렌더한다.
  await connection();

  const queryClient = new QueryClient();
  // 목업 모드만 서버에서 미리 받는다. 실연동 모드는 access 토큰이 브라우저
  // localStorage에만 있으므로 클라이언트에서 받는다.
  if (!isApiEnabled) {
    // 화면(useCalendarView, HomeWorkspace)과 같은 규칙: 오늘이 속한 달력의 달,
    // 내역은 그 달 그리드와 예산 기간을 합친 범위.
    const cycleStartDay = getMockCycleStartDay();
    const month = toMonthKey(getToday());
    const range = unionRange(
      buildMonthGrid(month),
      resolveBudgetPeriod(month, cycleStartDay),
    );
    await Promise.all([
      queryClient.prefetchQuery(budgetSettingsQuery()),
      queryClient.prefetchQuery(rangeTransactionsQuery(range.from, range.to)),
      // '고정 지출/수입 포함' 기본값(켬). 끈 사용자는 하이드레이션 뒤 클라이언트에서 다시 받는다.
      queryClient.prefetchQuery(
        monthSummaryQuery(month, DEFAULT_RECURRING_FILTERS),
      ),
      queryClient.prefetchQuery(monthBudgetQuery(month)),
    ]);
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <RequireAuth>
        <HomeWorkspace />
      </RequireAuth>
    </HydrationBoundary>
  );
}
