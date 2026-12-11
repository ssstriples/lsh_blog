import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";

// 관리자 화면은 검색엔진 색인 대상이 아니다 (접근 자체는 proxy.ts + 백엔드 requireAdmin이 막는다)
export const metadata: Metadata = {
  title: { default: "관리자", template: "%s | 관리자" },
  robots: { index: false, follow: false },
};

/** /admin/* 공통 레이아웃 — 대시보드/게시글/댓글/회원 탭 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-5xl px-4 pt-6">
        <AdminNav />
      </div>
      {children}
    </div>
  );
}
