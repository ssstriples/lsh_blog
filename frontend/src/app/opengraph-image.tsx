import { OG_SIZE, renderOgCard } from "@/lib/ogImage";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

// 사이트 기본 OG 이미지 — 하위 경로에 별도 opengraph-image가 없으면 이 이미지가 쓰인다 (빌드 시 정적 생성)
export const alt = `${SITE_NAME} — ${SITE_DESCRIPTION}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return renderOgCard({ title: SITE_DESCRIPTION, meta: "누구나 쓰고 함께 배우는 기술 블로그" });
}
