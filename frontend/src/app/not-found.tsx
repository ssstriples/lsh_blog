import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "페이지를 찾을 수 없습니다" };

/** 없는 주소, 삭제·비공개된 글 (notFound() 포함) */
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-32 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">페이지를 찾을 수 없습니다</h1>
      <p className="text-muted-foreground">주소가 바뀌었거나, 삭제되었거나, 비공개로 전환된 글입니다.</p>
      <div className="mt-2 flex gap-2">
        <Link href="/" className={buttonVariants()}>
          홈으로
        </Link>
        <Link href="/search" className={cn(buttonVariants({ variant: "outline" }))}>
          글 검색
        </Link>
      </div>
    </main>
  );
}
