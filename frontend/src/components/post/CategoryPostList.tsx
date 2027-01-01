"use client";

import { useCategories } from "@/hooks/useCategories";
import { CategoryNav } from "@/components/post/CategoryNav";
import { PostList } from "@/components/post/PostList";

export function CategoryPostList({ slug, page }: { slug: string; page: number }) {
  const { data: categories } = useCategories();
  const category = categories?.find((c) => c.slug === slug);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">{category?.name ?? slug}</h1>
      <CategoryNav current={slug} />
      <PostList page={page} basePath={`/category/${encodeURIComponent(slug)}`} category={slug} />
    </div>
  );
}
