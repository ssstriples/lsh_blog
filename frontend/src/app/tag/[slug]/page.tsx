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
  const { slug } = await props.params;
  const { page: pageParam } = await props.searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <TagPostList slug={slug} page={page} />
    </main>
  );
}
