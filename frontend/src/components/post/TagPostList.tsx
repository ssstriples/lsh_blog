"use client";

import { useTags } from "@/hooks/useTags";
import { PostList } from "@/components/post/PostList";

export function TagPostList({ slug, page }: { slug: string; page: number }) {
  const { data: tags } = useTags();
  const tag = tags?.find((t) => t.slug === slug);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">#{tag?.name ?? slug}</h1>
      <PostList page={page} basePath={`/tag/${encodeURIComponent(slug)}`} tag={slug} />
    </div>
  );
}
