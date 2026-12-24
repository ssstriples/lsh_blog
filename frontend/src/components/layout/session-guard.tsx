"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { getSession, signOut, useSession } from "next-auth/react";
import { toast } from "sonner";

const TOAST_ID = "session-expired";
/** 세션 조회가 실패한 뒤 다시 확인하는 간격 */
const RECHECK_INTERVAL_MS = 15 * 1000;

function isWritePath(pathname: string): boolean {
  return pathname === "/posts/new" || /^\/posts\/[^/]+\/edit$/.test(pathname);
}

/** 쓰던 글이 있으니 화면을 옮기지 않고 안내만 띄운다. */
function showWriteNotice(pathname: string) {
  const loginUrl = `/login?callbackUrl=${encodeURIComponent(pathname)}`;
  toast.error("로그인이 만료되어 저장할 수 없습니다. 쓰던 글은 이 브라우저에 보관됩니다.", {
    id: TOAST_ID,
    duration: Infinity,
    action: { label: "다시 로그인", onClick: () => void signOut({ callbackUrl: loginUrl }) },
  });
}

/**
 * 1) 세션 조회 실패에서 복구한다. next-auth는 조회가 한 번만 실패해도(절전 복귀, 네트워크 끊김) 로그아웃으로 처리하고
 *    다시 묻지 않는다. 진짜 로그아웃인지 직접 확인해, 아니면 세션을 되살린다.
 * 2) 리프레시 토큰이 거부된 세션(7일 넘게 미접속, 정지, 다른 곳에서 폐기)을 정리한다.
 *    그대로 두면 헤더는 로그인 상태인데 모든 요청이 401로 실패한다.
 *    - 글쓰기 화면: 안내만 띄운다
 *    - 로그인 전용 화면: 로그인 페이지로 보낸다
 *    - 공개 화면: 조용히 로그아웃해 비회원으로 계속 읽게 한다
 */
export function SessionGuard() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const isExpired = Boolean(session?.error);
  const wasLoggedInRef = useRef(false);

  useEffect(() => {
    if (status === "authenticated") {
      wasLoggedInRef.current = true;
      if (!isExpired) toast.dismiss(TOAST_ID); // 다른 탭에서 다시 로그인한 경우
      return;
    }
    // 글쓰기 화면은 로그인해야 열리므로(proxy.ts) 처음부터 비로그인으로 보여도 조회 실패로 의심한다
    if (status !== "unauthenticated" || !(wasLoggedInRef.current || isWritePath(pathname))) return;

    let done = false;
    const recheck = async () => {
      const res = await fetch("/api/auth/session").catch(() => null);
      const body = res?.ok ? await res.json().catch(() => undefined) : undefined;
      if (done || body === undefined) return; // 아직 닿지 않음 — 다음 기회에 다시 확인
      done = true;

      if (body?.user) {
        void getSession(); // SessionProvider에 "다시 읽어라" 신호를 보낸다
        return;
      }
      wasLoggedInRef.current = false;
      if (isWritePath(pathname)) showWriteNotice(pathname);
    };
    const recheckOnEvent = () => {
      if (!done && document.visibilityState === "visible") void recheck();
    };

    recheckOnEvent();
    const timer = setInterval(recheckOnEvent, RECHECK_INTERVAL_MS);
    window.addEventListener("online", recheckOnEvent);
    document.addEventListener("visibilitychange", recheckOnEvent);
    return () => {
      done = true;
      clearInterval(timer);
      window.removeEventListener("online", recheckOnEvent);
      document.removeEventListener("visibilitychange", recheckOnEvent);
    };
  }, [status, isExpired, pathname]);

  useEffect(() => {
    if (!isExpired) return;
    if (isWritePath(pathname)) {
      showWriteNotice(pathname);
      return;
    }

    if (/^\/(my|admin)(\/|$)/.test(pathname)) {
      void signOut({ callbackUrl: `/login?callbackUrl=${encodeURIComponent(pathname)}` });
      return;
    }

    void signOut({ redirect: false }).then(() =>
      toast.info("로그인이 만료되어 로그아웃되었습니다.", { id: TOAST_ID, duration: 5000 }),
    );
  }, [isExpired, pathname]);

  return null;
}
