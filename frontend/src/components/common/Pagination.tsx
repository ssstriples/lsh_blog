import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

interface PaginationProps {
  page: number;
  totalPages: number;
  /** 페이지 링크를 만들 basePath (예: "/", "/category/tech") */
  basePath: string;
  /** 페이지 이동 시 유지할 다른 쿼리 (예: 검색어/상태 필터) */
  query?: Record<string, string | undefined>;
}

export function Pagination({
  page,
  totalPages,
  basePath,
  query: extraQuery = {},
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const hrefFor = (target: number) => {
    const search = new URLSearchParams();
    Object.entries(extraQuery).forEach(([key, value]) => {
      if (value) search.set(key, value);
    });
    if (target > 1) search.set("page", String(target));
    const query = search.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

  return (
    <nav className="flex items-center justify-center gap-1" aria-label="페이지네이션">
      <Link
        href={hrefFor(Math.max(1, page - 1))}
        aria-label="이전 페이지"
        aria-disabled={page <= 1}
        tabIndex={page <= 1 ? -1 : undefined}
        className={cn(
          buttonVariants({ variant: "outline", size: "icon-sm" }),
          page <= 1 && "pointer-events-none opacity-50",
        )}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden />
      </Link>

      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
        <Link
          key={p}
          href={hrefFor(p)}
          aria-current={p === page ? "page" : undefined}
          className={cn(
            buttonVariants({ variant: p === page ? "default" : "outline", size: "icon-sm" }),
          )}
        >
          {p}
        </Link>
      ))}

      <Link
        href={hrefFor(Math.min(totalPages, page + 1))}
        aria-label="다음 페이지"
        aria-disabled={page >= totalPages}
        tabIndex={page >= totalPages ? -1 : undefined}
        className={cn(
          buttonVariants({ variant: "outline", size: "icon-sm" }),
          page >= totalPages && "pointer-events-none opacity-50",
        )}
      >
        <ChevronRight className="h-4 w-4" aria-hidden />
      </Link>
    </nav>
  );
}
