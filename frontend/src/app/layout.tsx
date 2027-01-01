import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
// 글자 묶음별로 나뉜 파일이라 화면에 실제로 쓰인 글자가 든 조각만 내려받는다 (자체 호스팅 — CSP font-src 'self' 그대로)
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { Providers } from "@/components/layout/providers";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Toaster } from "@/components/ui/sonner";
import { BASE_OPEN_GRAPH, RSS_ALTERNATE, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // 상대 경로로 적은 URL 메타데이터(canonical, og:url, og:image 등)의 기준 주소
  metadataBase: new URL(SITE_URL),
  // 하위 페이지가 title만 정하면 "제목 | lsh_blog"가 된다
  title: { default: `${SITE_NAME} — ${SITE_DESCRIPTION}`, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // ⚠️ canonical은 여기 두지 않는다 — 레이아웃 값은 하위 페이지로 상속되어, 모든 페이지가 "/"의 복제본이라고
  //    선언하게 된다. canonical은 각 페이지(홈: app/page.tsx, 글: posts/[slug]/page.tsx)가 정한다.
  alternates: { types: RSS_ALTERNATE },
  openGraph: {
    ...BASE_OPEN_GRAPH,
    type: "website",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Providers>
            <a
              href="#content"
              className="bg-background sr-only z-50 rounded-lg border px-4 py-2 text-sm focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
            >
              본문 바로가기
            </a>
            <Header />
            <div id="content" tabIndex={-1} />
            {children}
            <Footer />
            <Toaster />
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
