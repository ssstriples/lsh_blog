"use client";

import { useEffect } from "react";
import { apiFetch } from "@/lib/api";

/**
 * 상세 페이지를 연 "브라우저"가 직접 조회를 기록한다 (POST /api/posts/:id/view, IP당 1회).
 * 상세 본문은 ISR 캐시라 서버 fetch로 세면 실제 방문자가 집계되지 않는다 — 그래서 조회는 클라이언트에서 보낸다.
 * 화면에 그리는 것은 없다. 실패해도 사용자 경험과 무관하므로 조용히 무시한다.
 */
export function ViewTracker({ postId }: { postId: string }) {
  useEffect(() => {
    apiFetch(`/api/posts/${postId}/view`, { method: "POST" }).catch(() => {});
  }, [postId]);

  return null;
}
