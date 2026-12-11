import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { connection } from "next/server";
import { RequireAuth } from "./_components/auth/AuthGate";
import HomeWorkspace from "./_components/home/HomeWorkspace";
import { getMockCycleStartDay } from "./_features/budgets/mockSettings";
import { budgetMonthOf, resolveBudgetPeriod } from "./_features/budgets/period";
import {
  budgetSettingsQuery,
  monthBudgetQuery,
} from "./_features/budgets/queries";
import {
  monthSummaryQuery,
  rangeTransactionsQuery,
} from "./_features/transactions/queries";
import { isApiEnabled } from "./_lib/apiClient";
import { buildPeriodGrid, getToday } from "./_lib/date";

export default async function Home() {
  // '오늘'이 빌드 시점에 고정되지 않도록 요청마다 렌더한다.
  await connection();

  const queryClient = new QueryClient();
  // 목업 모드만 서버에서 미리 받는다. 실연동 모드는 access 토큰이 브라우저
  // localStorage에만 있으므로 클라이언트에서 받는다.
  if (!isApiEnabled) {
    // 화면(useCalendarView, HomeWorkspace)과 같은 규칙으로 오늘이 속한 예산 월과 그리드를 정한다.
    const cycleStartDay = getMockCycleStartDay();
    const month = budgetMonthOf(getToday(), cycleStartDay);
    const grid = buildPeriodGrid(resolveBudgetPeriod(month, cycleStartDay));
    await Promise.all([
      queryClient.prefetchQuery(budgetSettingsQuery()),
      queryClient.prefetchQuery(rangeTransactionsQuery(grid.from, grid.to)),
      queryClient.prefetchQuery(monthSummaryQuery(month)),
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
