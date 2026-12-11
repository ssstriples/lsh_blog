import { apiFetch, ApiError } from "@/lib/api";
import type { FeedPost, PostDetail } from "@/types/post";

/** 상세 페이지 ISR 주기와 맞춘다 (app/posts/[slug]/page.tsx의 revalidate) */
const POST_REVALIDATE_SECONDS = 60;

/**
 * 서버(ISR·메타데이터·OG 이미지)에서 공개 글 1개를 가져온다. 없으면 null.
 * 같은 렌더링 안에서 page와 generateMetadata가 각각 호출해도 Next.js가 같은 fetch를 한 번으로 합친다(요청 메모이제이션).
 * 이 GET은 조회수를 올리지 않는다 — 조회 기록은 브라우저의 ViewTracker가 따로 보낸다.
 */
export async function getPublishedPost(slug: string): Promise<PostDetail | null> {
  try {
    return await apiFetch<PostDetail>(`/api/posts/${encodeURIComponent(slug)}`, {
      next: { revalidate: POST_REVALIDATE_SECONDS },
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

/** RSS·사이트맵용 최신 공개 글 (평문 요약 포함) */
export async function getFeedPosts(limit: number, revalidate: number): Promise<FeedPost[]> {
  const data = await apiFetch<{ posts: FeedPost[] }>(`/api/posts/feed?limit=${limit}`, {
    next: { revalidate },
  });
  return data.posts;
}
