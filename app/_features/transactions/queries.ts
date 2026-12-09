import {
  keepPreviousData,
  queryOptions,
  useQuery,
} from "@tanstack/react-query";
import { fetchMonthTransactions } from "./api";

export const transactionKeys = {
  all: ["transactions"] as const,
  month: (month: string) => [...transactionKeys.all, "month", month] as const,
};

export function monthTransactionsQuery(month: string) {
  return queryOptions({
    queryKey: transactionKeys.month(month),
    queryFn: () => fetchMonthTransactions(month),
  });
}

export function useMonthTransactions(month: string) {
  return useQuery({
    ...monthTransactionsQuery(month),
    placeholderData: keepPreviousData,
  });
}
