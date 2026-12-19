import type { Metadata } from "next";
import { RequireAuth } from "../_components/auth/AuthGate";
import HistoryWorkspace from "../_components/history/HistoryWorkspace";

export const metadata: Metadata = {
  title: "내역 · 가계부",
};

/** 홈·통계와 같이 데이터는 브라우저에서 받고, 마운트 뒤에 그린다(정적 export). */
export default function HistoryPage() {
  return (
    <RequireAuth>
      <HistoryWorkspace />
    </RequireAuth>
  );
}
