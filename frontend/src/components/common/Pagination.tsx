import { Fragment } from "react";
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

/** 처음·끝·현재와 그 양옆만 남긴다. 페이지가 많을 때 전부 그리면 휴대폰에서 앞쪽 번호가 화면 밖으로 밀려 누를 수 없다. */
function getVisiblePages(page: number, totalPages: number): number[] {
  return [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);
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
    <nav className="flex flex-wrap items-center justify-center gap-1" aria-label="페이지네이션">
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

      {getVisiblePages(page, totalPages).map((p, i, pages) => (
        <Fragment key={p}>
          {i > 0 && p - pages[i - 1] > 1 && (
            <span aria-hidden className="text-muted-foreground px-0.5 text-sm">
              …
            </span>
          )}
          <Link
            href={hrefFor(p)}
            aria-label={`${p}페이지`}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              buttonVariants({ variant: p === page ? "default" : "outline", size: "icon-sm" }),
              "w-auto min-w-7 px-1.5",
            )}
          >
            {p}
          </Link>
        </Fragment>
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
