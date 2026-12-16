import { RequireAuth } from "./_components/auth/AuthGate";
import HomeWorkspace from "./_components/home/HomeWorkspace";

/**
 * 정적 export 페이지. 데이터는 목업·실연동 모두 브라우저에서 받는다
 * ('오늘'이 빌드 시점에 고정되지 않도록 RequireAuth가 마운트 뒤에 그린다).
 */
export default function Home() {
  return (
    <RequireAuth>
      <HomeWorkspace />
    </RequireAuth>
  );
}
