"use client";

import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** 화면을 그리다 실패했을 때 (예: API 서버에 닿지 못함) */
export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-32 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">화면을 불러오지 못했습니다</h1>
      <p className="text-muted-foreground">일시적인 문제일 수 있습니다. 잠시 후 다시 시도해주세요.</p>
      <div className="mt-2 flex gap-2">
        <Button onClick={() => retry()}>다시 시도</Button>
        <Link href="/" className={cn(buttonVariants({ variant: "outline" }))}>
          홈으로
        </Link>
      </div>
    </main>
  );
}
