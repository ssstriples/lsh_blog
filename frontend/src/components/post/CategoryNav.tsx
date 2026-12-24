"use client";

import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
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
    <nav aria-label="카테고리" className="flex flex-wrap gap-2">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          // cn()으로 감싸야 variant의 테두리 색이 기본값(투명)을 이긴다
          className={cn(
            buttonVariants({ variant: item.active ? "default" : "outline", size: "sm" }),
          )}
        >
          {item.name}
        </Link>
      ))}
    </nav>
  );
}
