import type { Metadata } from "next";
import { UserPostList } from "@/components/post/UserPostList";
import { apiFetch } from "@/lib/api";
import { RSS_ALTERNATE, SITE_NAME } from "@/lib/site";
import type { PostListData } from "@/types/post";

export async function generateMetadata(props: PageProps<"/users/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  // 회원 정보 API가 따로 없어 공개 글 1개에서 닉네임을 얻는다 (UserPostList와 같은 방식)
  const data = await apiFetch<PostListData>(
    `/api/posts?authorId=${encodeURIComponent(id)}&limit=1`,
    {
      next: { revalidate: 3600 },
    },
  ).catch(() => null);
  const name = data?.posts[0]?.author.name;
  return {
    title: name ? `${name}님의 글` : "작성자 프로필",
    description: name ? `${SITE_NAME}에서 ${name}님이 쓴 글 모음` : undefined,
    alternates: { canonical: `/users/${encodeURIComponent(id)}`, types: RSS_ALTERNATE },
  };
}

export default async function UserProfilePage(props: PageProps<"/users/[id]">) {
  const { id } = await props.params;
  const { page: pageParam } = await props.searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  return (
    <main className="max-w-reading-page mx-auto w-full flex-1 px-4 py-10 sm:py-12">
      <UserPostList userId={id} page={page} />
    </main>
  );
}
