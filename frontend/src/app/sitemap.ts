import type { MetadataRoute } from "next";
import { apiFetch } from "@/lib/api";
import { absoluteUrl } from "@/lib/site";
import type { PostListData } from "@/types/post";
import type { Category, Tag } from "@/types/taxonomy";

/**
 * /sitemap.xml — Next.js 내장 sitemap 파일 규칙 사용 (tasks.md의 next-sitemap 패키지 대신).
 * App Router가 sitemap.ts/robots.ts를 기본 지원하고, 데이터(공개 글)를 API에서 직접 읽어 만들 수 있어
 * 별도 빌드 후처리 패키지가 필요 없다.
 */
export const revalidate = 3600; // 1시간마다 다시 생성

const PAGE_SIZE = 50; // 목록 API 최대 limit
const MAX_PAGES = 20; // 최대 1,000개 — 넘어가면 generateSitemaps로 나누는 것을 고려

async function getAllPublishedPosts() {
  const posts: PostListData["posts"] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await apiFetch<PostListData>(`/api/posts?page=${page}&limit=${PAGE_SIZE}`, {
      next: { revalidate },
    });
    posts.push(...data.posts);
    if (page >= data.pagination.totalPages) break;
  }
  return posts;
}

/**
 * 백엔드에 닿지 못하면(예: CI의 `next build` 시점에 API 서버가 없을 때) 빌드를 깨뜨리지 않고 정적 경로만 내보낸다.
 * revalidate 주기마다 다시 시도하므로 서버가 살아나면 다음 생성 때 글 목록이 채워진다.
 */
async function orEmpty<T>(promise: Promise<T[]>, label: string): Promise<T[]> {
  try {
    return await promise;
  } catch (err) {
    console.warn(`[sitemap] ${label} 조회 실패 — 빈 목록으로 생성합니다: ${String(err)}`);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories, tags] = await Promise.all([
    orEmpty(getAllPublishedPosts(), "게시글"),
    orEmpty(apiFetch<Category[]>("/api/categories", { next: { revalidate } }), "카테고리"),
    orEmpty(apiFetch<Tag[]>("/api/tags", { next: { revalidate } }), "태그"),
  ]);

  const latest = posts[0]?.updatedAt;

  return [
    { url: absoluteUrl("/"), lastModified: latest, changeFrequency: "daily", priority: 1 },
    ...posts.map((post) => ({
      url: absoluteUrl(`/posts/${post.slug}`),
      lastModified: post.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...categories.map((category) => ({
      url: absoluteUrl(`/category/${encodeURIComponent(category.slug)}`),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    // 글이 하나도 없는 태그는 빈 페이지라 제외
    ...tags
      .filter((tag) => tag.postCount > 0)
      .map((tag) => ({
        url: absoluteUrl(`/tag/${encodeURIComponent(tag.slug)}`),
        changeFrequency: "weekly" as const,
        priority: 0.4,
      })),
    ...["/terms", "/privacy"].map((path) => ({
      url: absoluteUrl(path),
      changeFrequency: "yearly" as const,
      priority: 0.1,
    })),
  ];
}
