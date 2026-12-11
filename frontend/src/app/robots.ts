import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

/**
 * /robots.txt — 검색엔진이 수집하지 않아도 되는(또는 수집하면 안 되는) 경로를 알려준다.
 * ⚠️ robots.txt는 "보안"이 아니다. 관리자/마이페이지 보호는 proxy.ts와 백엔드 권한 검증이 담당하고,
 *    여기서는 로그인 화면·빈 작성 폼 같은 쓸모없는 페이지가 검색 결과에 뜨지 않게 할 뿐이다.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/my",
        "/posts/new",
        "/posts/*/edit",
        "/login",
        "/signup",
        "/search",
        "/403",
        "/api/",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
