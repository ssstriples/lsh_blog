"use client";

import { usePosts } from "@/hooks/usePosts";
import { PostListItem } from "@/components/post/PostListItem";
import { ListSkeleton } from "@/components/common/ListSkeleton";
import { Pagination } from "@/components/common/Pagination";
import type { ListPostsParams } from "@/types/post";

const PAGE_SIZE = 12;

interface PostListProps extends Omit<ListPostsParams, "page" | "limit"> {
  page: number;
  /** 페이지네이션 링크 basePath (예: "/", "/category/tech") */
  basePath: string;
}

export function PostList({ page, basePath, ...filters }: PostListProps) {
  const { data, isPending, isError } = usePosts({ ...filters, page, limit: PAGE_SIZE });

  if (isPending) {
    return <ListSkeleton label="글 목록을 불러오는 중" />;
  }

  if (isError) {
    return (
      <p className="text-destructive py-16 text-center text-sm">
        게시글을 불러오지 못했습니다. 잠시 후 다시 시도해주세요.
      </p>
    );
  }

  if (data.posts.length === 0) {
    return (
      <p className="text-muted-foreground py-16 text-center text-sm">아직 게시글이 없습니다.</p>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <ul className="divide-y">
        {data.posts.map((post) => (
          <PostListItem key={post.id} post={post} />
        ))}
      </ul>
      <Pagination
        page={data.pagination.page}
        totalPages={data.pagination.totalPages}
        basePath={basePath}
      />
    </div>
  );
}
