import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { connection } from "next/server";
import HomeWorkspace from "./_components/home/HomeWorkspace";
import { monthTransactionsQuery } from "./_features/transactions/queries";
import { getToday, toMonthKey } from "./_lib/date";

export default async function Home() {
  // '오늘'이 빌드 시점에 고정되지 않도록 요청마다 렌더한다.
  await connection();

  const queryClient = new QueryClient();
  await queryClient.prefetchQuery(
    monthTransactionsQuery(toMonthKey(getToday())),
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <HomeWorkspace />
    </HydrationBoundary>
  );
}
