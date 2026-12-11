/**
 * 사이트 전역 정보 — 메타데이터, OG 이미지, sitemap/robots, RSS, JSON-LD가 같은 값을 쓴다.
 * SITE_URL은 검색엔진·SNS에 노출되는 "절대 주소"의 기준이라 배포 시 반드시 실제 도메인이어야 한다.
 * 우선순위: ① NEXT_PUBLIC_SITE_URL(직접 지정, 예: https://blog.example.com — 커스텀 도메인 연결 후 권장)
 *          ② Vercel이 자동으로 넣어주는 VERCEL_PROJECT_PRODUCTION_URL(프로젝트 대표 도메인, 프로토콜 없음)
 *          ③ 로컬 개발용 http://localhost:3000
 * 이 파일은 서버 코드(메타데이터/OG/sitemap/RSS)에서만 쓴다 — 클라이언트 컴포넌트에서 import하면 ②가 비어 하이드레이션 불일치가 난다.
 */
const vercelProductionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (vercelProductionHost ? `https://${vercelProductionHost}` : "http://localhost:3000")
).replace(/\/$/, "");
export const SITE_NAME = "lsh_blog";
export const SITE_DESCRIPTION = "개발하면서 배운 것들을 기록합니다.";

/**
 * Next.js 메타데이터는 최상위 키 단위로 덮어쓴다 — 하위 페이지가 openGraph/alternates를 정하면 레이아웃 값이 통째로 사라진다.
 * 그래서 모든 페이지에 공통으로 붙어야 하는 값은 상수로 두고 각 페이지가 펼쳐(...) 쓴다.
 */
export const RSS_ALTERNATE = {
  "application/rss+xml": [{ url: "/rss.xml", title: `${SITE_NAME} RSS` }],
};
export const BASE_OPEN_GRAPH = { siteName: SITE_NAME, locale: "ko_KR" } as const;

/** 절대 URL로 변환 ("/posts/a" → "https://…/posts/a") */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** 게시글 HTML → 메타 description/RSS용 평문 (태그 제거, 엔티티 디코딩, 공백 정리, 길이 제한) */
export function toPlainText(html: string, maxLength = 160): string {
  const text = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

/** URL 파라미터의 퍼센트 인코딩을 안전하게 푼다 (이미 풀린 값이거나 잘못된 인코딩이면 그대로) */
export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
