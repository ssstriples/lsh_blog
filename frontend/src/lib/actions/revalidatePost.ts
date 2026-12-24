"use server";

import { revalidatePath } from "next/cache";
import { readSession } from "@/lib/auth";

const SLUG_PATTERN = /^[a-z0-9-]{1,200}$/;

/**
 * 게시글 저장/상태 변경/삭제 후 캐시된 상세 페이지(`/posts/[slug]`)와 공유 이미지, RSS, 사이트맵을 즉시 무효화한다.
 * RSS에는 제목과 본문 앞부분이 들어가므로, 빠뜨리면 비공개로 돌리거나 삭제한 글이 최대 1시간 넘게 계속 공개된다.
 * Server Action은 누구나 호출할 수 있는 공개 엔드포인트이므로 로그인 여부와 slug 형식을 검증한다.
 */
export async function revalidatePostPages(slugs: string[]): Promise<void> {
  const session = await readSession();
  if (!session?.user) return;

  for (const slug of new Set(slugs)) {
    if (!SLUG_PATTERN.test(slug)) continue;
    revalidatePath(`/posts/${slug}`);
    revalidatePath(`/posts/${slug}/opengraph-image`);
  }
  revalidatePath("/rss.xml");
  revalidatePath("/sitemap.xml");
}
