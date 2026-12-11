import type { Metadata } from "next";
import { PostGrid } from "@/components/post/PostGrid";
import { RSS_ALTERNATE } from "@/lib/site";

// 홈의 대표 주소 (title/description/OG는 루트 레이아웃 기본값을 그대로 쓴다)
export const metadata: Metadata = {
  alternates: { canonical: "/", types: RSS_ALTERNATE },
};

export default async function Home(props: PageProps<"/">) {
  const { page: pageParam } = await props.searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  return (
    <div className="flex flex-1 flex-col">
      <section className="bg-muted/30 border-b py-12 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">lsh_blog</h1>
        <p className="text-muted-foreground mt-2">개발하면서 배운 것들을 기록합니다.</p>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <PostGrid page={page} basePath="/" />
      </main>
    </div>
  );
}
