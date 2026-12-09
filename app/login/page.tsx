import type { Metadata } from "next";
import AuthForm from "../_components/auth/AuthForm";

export const metadata: Metadata = {
  title: "로그인 | 가계부",
  description: "가계부에 로그인하거나 새 계정을 만드세요.",
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-5 pt-12 pb-24">
      <AuthForm />
    </main>
  );
}
