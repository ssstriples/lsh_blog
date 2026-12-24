import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/** 백엔드 API 주소 — CSP connect-src에 허용해야 브라우저가 댓글·좋아요·업로드 요청을 보낼 수 있다 */
const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4100").origin;
  } catch {
    return "";
  }
})();

/**
 * 업로드 이미지(/uploads/*)를 전달받을 백엔드 주소. 백엔드가 같은 PC에 있으면 INTERNAL_API_URL로 바로 간다 (lib/api.ts와 같은 규칙).
 * ⚠️ rewrites는 빌드할 때 굳는다 — 값을 바꾸면 다시 빌드해야 한다.
 */
const uploadsOrigin = (process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4100").replace(/\/$/, "");

/**
 * 🔐 Content-Security-Policy
 * 게시글 본문 sanitize(lib/sanitizeHtml.ts)가 뚫렸을 때를 대비한 두 번째 방어선이다.
 *
 * - script-src 'unsafe-inline': Next.js가 하이드레이션용 인라인 스크립트를 넣는다. nonce 방식은 모든 페이지를 요청마다 동적 렌더링해야 해서
 *   ISR(캐시된 글 상세)을 포기해야 하므로 택하지 않았다. 대신 외부 스크립트 로드 자체는 'self'로 막는다.
 * - frame-src 'none' / frame-ancestors 'none': 글 안에 iframe을 끼워 넣거나, 이 사이트를 다른 사이트의 iframe에 넣는 것(클릭재킹)을 모두 차단
 * - img-src: 업로드 이미지(/uploads, 'self'에 포함) + data/blob(에디터 미리보기). 본문에 외부 이미지를 직접 넣는 것은 막힌다.
 * - 처음 적용할 때는 CSP_REPORT_ONLY=1 로 "차단하지 않고 콘솔에 위반만 기록"하며 화면이 멀쩡한지 확인할 수 있다.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin}${isDev ? " ws: wss:" : ""}`.trim(),
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: process.env.CSP_REPORT_ONLY ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy", value: csp },
  // CSP를 지원하지 않는 구형 브라우저용 (frame-ancestors와 같은 목적)
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // HTTPS 강제 — 운영에서만 (로컬 http 개발을 막지 않도록)
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  poweredByHeader: false, // X-Powered-By: Next.js 제거 (불필요한 기술 노출)
  images: {
    // 업로드 이미지만 최적화한다 (외부 이미지·쿼리스트링이 붙은 주소는 400)
    localPatterns: [{ pathname: "/uploads/**", search: "" }],
  },
  // 이미지를 같은 도메인으로 보여준다 → 글에 백엔드 주소가 박히지 않고, CSP에 외부 도메인을 열 필요가 없다
  async rewrites() {
    return [{ source: "/uploads/:path*", destination: `${uploadsOrigin}/uploads/:path*` }];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
