import type { Metadata } from "next";
import { CategoryPostList } from "@/components/post/CategoryPostList";
import { apiFetch } from "@/lib/api";
import { RSS_ALTERNATE, SITE_NAME, safeDecode } from "@/lib/site";
import type { Category } from "@/types/taxonomy";

export async function generateMetadata(props: PageProps<"/category/[slug]">): Promise<Metadata> {
  const slug = safeDecode((await props.params).slug);
  const categories = await apiFetch<Category[]>("/api/categories", {
    next: { revalidate: 3600 },
  }).catch(() => []);
  const name = categories.find((c) => c.slug === slug)?.name ?? slug;
  return {
    title: `${name} 카테고리`,
    description: `${SITE_NAME}의 ${name} 카테고리 글 모음`,
    alternates: { canonical: `/category/${encodeURIComponent(slug)}`, types: RSS_ALTERNATE },
  };
}

export default async function CategoryPage(props: PageProps<"/category/[slug]">) {
  // params는 퍼센트 인코딩된 채로 온다 — 풀지 않으면 API 호출 때 이중 인코딩되어 한글 카테고리가 항상 빈 목록이 된다
  const slug = safeDecode((await props.params).slug);
  const { page: pageParam } = await props.searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  return (
    <main className="max-w-reading-page mx-auto w-full flex-1 px-4 py-10 sm:py-12">
      <CategoryPostList slug={slug} page={page} />
    </main>
  );
}
