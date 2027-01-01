"use client";

import Link from "next/link";

import { useCategories } from "@/hooks/useCategories";
import { cn } from "@/lib/utils";

/** 카테고리로 글을 좁혀 보는 입구 (홈, 카테고리 페이지). 카테고리가 하나도 없으면 아무것도 그리지 않는다. */
export function CategoryNav({ current }: { current?: string }) {
  const { data: categories } = useCategories();
  if (!categories || categories.length === 0) return null;

  const items = [
    { key: "all", name: "전체", href: "/", active: current === undefined },
    ...categories.map((category) => ({
      key: category.id,
      name: category.name,
      href: `/category/${encodeURIComponent(category.slug)}`,
      active: category.slug === current,
    })),
  ];

  return (
    <nav aria-label="카테고리" className="flex flex-wrap gap-x-6 border-b">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          // 현재 위치는 색만이 아니라 굵기와 밑줄로도 구분한다 (WCAG 1.4.1)
          className={cn(
            "-mb-px inline-flex min-h-11 items-center border-b-2 transition-colors",
            item.active
              ? "border-primary text-primary font-semibold"
              : "text-muted-foreground hover:text-foreground border-transparent",
          )}
        >
          {item.name}
        </Link>
      ))}
    </nav>
  );
}
