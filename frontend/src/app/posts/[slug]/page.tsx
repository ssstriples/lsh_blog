import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";

import { renderPostContent } from "@/lib/renderPostContent";
import { getPublishedPost } from "@/lib/posts";
import { BASE_OPEN_GRAPH, RSS_ALTERNATE, SITE_NAME, absoluteUrl, toPlainText } from "@/lib/site";
import { Badge } from "@/components/ui/badge";
import { PostContent } from "@/components/post/PostContent";
import { PostToc } from "@/components/post/PostToc";
import { PostOwnerActions } from "@/components/post/PostOwnerActions";
import { CommentSection } from "@/components/comment/CommentSection";
import { LikeButton } from "@/components/post/LikeButton";
import { ViewTracker } from "@/components/post/ViewTracker";
import { formatDate } from "@/lib/formatDate";
import { cn } from "@/lib/utils";
import type { PostDetail } from "@/types/post";

// ISR — 60초마다 재검증, 그 사이엔 캐시된 정적 페이지를 제공한다.
export const revalidate = 60;

/** 빈 배열이라도 있어야 동적 경로가 "첫 요청 때 만들어 캐시"(ISR)된다 — 없으면 방문할 때마다 본문을 다시 렌더링한다. */
export async function generateStaticParams() {
  return [];
}

/** 게시글별 메타 태그 — 검색 결과 제목/설명, SNS 공유 카드(OG 이미지는 같은 폴더의 opengraph-image.tsx) */
export async function generateMetadata(props: PageProps<"/posts/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "게시글을 찾을 수 없습니다", robots: { index: false } };

  const description = toPlainText(post.content, 160);
  const path = `/posts/${post.slug}`;

  return {
    title: post.title,
    description,
    alternates: { canonical: path, types: RSS_ALTERNATE },
    openGraph: {
      ...BASE_OPEN_GRAPH,
      type: "article",
      url: path,
      title: post.title,
      description,
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt,
      authors: [absoluteUrl(`/users/${post.author.id}`)],
      tags: post.tags.map(({ tag }) => tag.name),
    },
    twitter: { card: "summary_large_image", title: post.title, description },
  };
}

/** 검색엔진용 구조화 데이터 (schema.org BlogPosting) */
function blogPostingJsonLd(post: PostDetail) {
  const url = absoluteUrl(`/posts/${post.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: toPlainText(post.content, 160),
    url,
    mainEntityOfPage: url,
    image: absoluteUrl(`/posts/${post.slug}/opengraph-image`),
    datePublished: post.publishedAt ?? post.createdAt,
    dateModified: post.updatedAt,
    author: {
      "@type": "Person",
      name: post.author.name,
      url: absoluteUrl(`/users/${post.author.id}`),
    },
    publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    keywords: post.tags.map(({ tag }) => tag.name).join(", ") || undefined,
    articleSection: post.category?.name,
    inLanguage: "ko-KR",
  };
}

export default async function PostDetailPage(props: PageProps<"/posts/[slug]">) {
  const { slug } = await props.params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  const { html, toc } = await renderPostContent(post.content);

  return (
    // 목차가 없는 글은 폭을 좁혀, 목차가 있는 글과 같은 줄 길이(max-w-reading, 680px)로 읽히게 한다
    <main
      className={cn(
        "mx-auto w-full flex-1 px-4 py-10 sm:py-12",
        toc.length > 0 ? "max-w-5xl" : "max-w-reading-page",
      )}
    >
      {/* JSON.stringify는 "</script>" 같은 문자열을 막지 못한다 — "<"를 유니코드 이스케이프해 스크립트 탈출(XSS)을 차단 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(blogPostingJsonLd(post)).replace(/</g, "\\u003c"),
        }}
      />
      <ViewTracker postId={post.id} />

      {/* 목차가 숨는 좁은 화면에서는 머리글도 본문과 같은 폭으로 맞춘다 */}
      <header className="max-w-reading mx-auto flex w-full flex-col gap-4 border-b pb-6 lg:max-w-none">
        <h1 className="text-3xl leading-tight font-bold break-words sm:text-4xl">{post.title}</h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
            <Link href={`/users/${post.author.id}`} className="hover:text-foreground font-medium">
              {post.author.name}
            </Link>
            {post.publishedAt && (
              <>
                <span aria-hidden>·</span>
                <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              </>
            )}
            {post.category && (
              <>
                <span aria-hidden>·</span>
                <Link
                  href={`/category/${encodeURIComponent(post.category.slug)}`}
                  className="hover:text-foreground"
                >
                  {post.category.name}
                </Link>
              </>
            )}
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-4 w-4" aria-hidden />
              <span className="sr-only">조회수</span>
              {post.viewCount}
            </span>
          </div>
          <PostOwnerActions postId={post.id} slug={post.slug} authorId={post.author.id} />
        </div>
      </header>

      <div className="flex gap-8 py-8">
        <PostToc items={toc} />
        <div className="max-w-reading mx-auto min-w-0 flex-1 lg:mx-0">
          <PostContent html={html} />

          {post.tags.length > 0 && (
            <div className="mt-10 flex flex-wrap gap-2">
              {post.tags.map(({ tag }) => (
                <Badge
                  key={tag.id}
                  variant="outline"
                  className="h-8 px-3 text-sm pointer-coarse:h-11 pointer-coarse:px-4"
                  render={<Link href={`/tag/${encodeURIComponent(tag.slug)}`} />}
                >
                  #{tag.name}
                </Badge>
              ))}
            </div>
          )}

          {/* 좋아요 수/여부도 사람마다 다르므로 ISR 본문과 분리해 클라이언트에서 조회 */}
          <div className="mt-8 flex justify-center">
            <LikeButton postId={post.id} />
          </div>

          {/* 본문은 ISR 캐시, 댓글은 클라이언트에서 실시간으로 불러온다 */}
          <CommentSection postId={post.id} postAuthorId={post.author.id} />
        </div>
      </div>
    </main>
  );
}
