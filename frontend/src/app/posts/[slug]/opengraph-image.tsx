import { OG_SIZE, renderOgCard } from "@/lib/ogImage";
import { getPublishedPost } from "@/lib/posts";
import { formatDate } from "@/lib/formatDate";

// 게시글별 OG 이미지 — 제목·작성자·날짜·태그로 공유 카드를 만든다 (요청 시 생성 후 캐시)
export const alt = "게시글 미리보기 이미지";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);

  // 없는 글(또는 비공개)이면 사이트 기본 카드
  if (!post) return renderOgCard({});

  return renderOgCard({
    title: post.title,
    meta: [post.author.name, formatDate(post.publishedAt)].filter(Boolean).join(" · "),
    tags: post.tags.map(({ tag }) => tag.name),
  });
}
