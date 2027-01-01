import type { Metadata } from "next";
import { TagPostList } from "@/components/post/TagPostList";
import { RSS_ALTERNATE, SITE_NAME, safeDecode } from "@/lib/site";

export async function generateMetadata(props: PageProps<"/tag/[slug]">): Promise<Metadata> {
  const slug = safeDecode((await props.params).slug);
  return {
    title: `#${slug}`,
    description: `${SITE_NAME}의 #${slug} 태그 글 모음`,
    alternates: { canonical: `/tag/${encodeURIComponent(slug)}`, types: RSS_ALTERNATE },
  };
}

export default async function TagPage(props: PageProps<"/tag/[slug]">) {
  // params는 퍼센트 인코딩된 채로 온다 — 풀지 않으면 API 호출 때 이중 인코딩되어 한글 태그가 항상 빈 목록이 된다
  const slug = safeDecode((await props.params).slug);
  const { page: pageParam } = await props.searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  return (
    <main className="max-w-reading-page mx-auto w-full flex-1 px-4 py-10 sm:py-12">
      <TagPostList slug={slug} page={page} />
    </main>
  );
}
