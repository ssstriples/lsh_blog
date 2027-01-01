import Link from "next/link";
import Image from "next/image";

import { formatDate } from "@/lib/formatDate";
import type { PostSummary } from "@/types/post";

/** 글 목록의 한 줄. 썸네일은 있는 글에만 작게 보여줘, 없는 글도 빈자리 없이 완성돼 보이게 한다. */
export function PostListItem({ post }: { post: PostSummary }) {
  return (
    <li className="group relative flex items-start gap-4 py-6 sm:gap-6">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-sm">
          {post.category && <span className="text-primary font-medium">{post.category.name}</span>}
          {/* 구분점은 뒤 항목의 before로 붙인다 — 좁은 화면에서 줄이 바뀔 때 점만 줄 끝에 남지 않는다 */}
          {post.publishedAt && (
            <time
              dateTime={post.publishedAt}
              className="whitespace-nowrap not-first:before:mr-2 not-first:before:content-['·'/'']"
            >
              {formatDate(post.publishedAt)}
            </time>
          )}
          <span className="not-first:before:mr-2 not-first:before:content-['·'/'']">
            {post.author.name}
          </span>
        </div>

        <h2 className="text-xl leading-snug font-semibold">
          {/* after:inset-0 — 링크 이름은 제목만 읽히고, 누를 수 있는 영역은 항목 전체가 된다 */}
          <Link
            href={`/posts/${post.slug}`}
            className="group-hover:text-primary transition-colors after:absolute after:inset-0"
          >
            {post.title}
          </Link>
        </h2>

        {post.tags.length > 0 && (
          <ul aria-label="태그" className="text-muted-foreground flex flex-wrap gap-x-3 text-sm">
            {post.tags.map(({ tag }) => (
              <li key={tag.id}>#{tag.name}</li>
            ))}
          </ul>
        )}
      </div>

      {post.thumbnailUrl && (
        <div className="relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-lg sm:w-36">
          {/* 바로 옆 제목과 같은 내용이라 장식으로 둔다 (같은 말을 두 번 읽지 않게) */}
          <Image
            src={post.thumbnailUrl}
            alt=""
            fill
            sizes="(min-width: 640px) 144px, 80px"
            className="object-cover"
          />
        </div>
      )}
    </li>
  );
}
