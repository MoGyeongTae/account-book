import type { Metadata } from "next";
import { RedirectIfAuthenticated } from "../_components/auth/AuthGate";
import AuthForm from "../_components/auth/AuthForm";

export const metadata: Metadata = {
  title: "로그인 | 가계부",
  description: "가계부에 로그인하거나 새 계정을 만드세요.",
};

export default function LoginPage() {
  return (
    // 모바일: 헤더와 같은 16px 여백, 키보드가 올라와도 폼이 가려지지 않게 위쪽에 둔다.
    <main className="flex flex-1 items-start justify-center px-4 pt-14 pb-[calc(3rem+env(safe-area-inset-bottom))] sm:items-center sm:px-5 sm:pt-12 sm:pb-24">
      <RedirectIfAuthenticated>
        <AuthForm />
      </RedirectIfAuthenticated>
    </main>
  );
}
