import { Skeleton } from "@/components/ui/skeleton";

interface ListSkeletonProps {
  /** 화면낭독기에 읽어줄 문구 */
  label: string;
  rows?: number;
}

/** 목록을 불러오는 동안 보여주는 자리표시. 실제 항목과 모양을 맞춰 내용이 들어올 때 화면이 덜 움직인다. */
export function ListSkeleton({ label, rows = 4 }: ListSkeletonProps) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="divide-y">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex flex-col gap-3 py-6">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-6 w-4/5" />
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
      </div>
    </div>
  );
}
