import type { Metadata } from "next";
import { CategoryNav } from "@/components/post/CategoryNav";
import { PostList } from "@/components/post/PostList";
import { RSS_ALTERNATE, SITE_DESCRIPTION } from "@/lib/site";

// 홈의 대표 주소 (title/description/OG는 루트 레이아웃 기본값을 그대로 쓴다)
export const metadata: Metadata = {
  alternates: { canonical: "/", types: RSS_ALTERNATE },
};

export default async function Home(props: PageProps<"/">) {
  const { page: pageParam } = await props.searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  return (
    <main className="max-w-reading-page mx-auto flex w-full flex-1 flex-col gap-4 px-4 py-10 sm:py-12">
      <h1 className="text-3xl leading-tight font-bold">{SITE_DESCRIPTION}</h1>
      <CategoryNav />
      <PostList page={page} basePath="/" />
    </main>
  );
}
