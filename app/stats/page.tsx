import type { Metadata } from "next";
import { RequireAuth } from "../_components/auth/AuthGate";
import StatsWorkspace from "../_components/stats/StatsWorkspace";

export const metadata: Metadata = {
  title: "통계 · 가계부",
};

/** 홈과 같이 데이터는 브라우저에서 받고, 마운트 뒤에 그린다(정적 export). */
export default function StatsPage() {
  return (
    <RequireAuth>
      <StatsWorkspace />
    </RequireAuth>
  );
}
