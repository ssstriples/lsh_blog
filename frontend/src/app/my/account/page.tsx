import type { Metadata } from "next";
import { AccountSettings } from "@/components/account/AccountSettings";

export const metadata: Metadata = { title: "계정 설정", robots: { index: false, follow: false } };

// 🔒 로그인 필요 — proxy.ts가 /my/* 비로그인 접근을 /login으로 리다이렉트한다.
export default function AccountPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">계정 설정</h1>
      <AccountSettings />
    </main>
  );
}
