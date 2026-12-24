import type { Metadata } from "next";

// page.tsx가 클라이언트 컴포넌트라 metadata를 내보낼 수 없어 레이아웃에서 정한다
export const metadata: Metadata = { title: "회원가입" };

export default function SignupLayout({ children }: LayoutProps<"/signup">) {
  return children;
}
