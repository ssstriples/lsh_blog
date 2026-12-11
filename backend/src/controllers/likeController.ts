import crypto from "crypto";
import { Request, Response, NextFunction, CookieOptions } from "express";
import { getLikeStatus, toggleLike, type LikeIdentity } from "@/services/likeService";

const GUEST_ID_COOKIE_NAME = "guestId";
const GUEST_ID_PATTERN = /^[0-9a-f-]{36}$/; // crypto.randomUUID() 형식만 신뢰한다

/**
 * 쿠키 SameSite 정책 — 기본 "lax".
 * 프론트와 백엔드가 같은 사이트(같은 등록 도메인, 예: blog.example.com ↔ api.example.com, 또는 localhost 포트만 다름)면 Lax로 충분하다.
 * 기본 제공 도메인끼리(예: *.vercel.app ↔ *.up.railway.app)는 서로 다른 사이트라 Lax 쿠키가 fetch에 실리지 않는다 →
 * 임시로 GUEST_COOKIE_SAMESITE=none 으로 두면 동작하지만, Safari/Firefox 등은 서드파티 쿠키를 막으므로 커스텀 도메인(T100) 연결을 권장한다.
 */
const guestCookieSameSite: CookieOptions["sameSite"] =
  process.env.GUEST_COOKIE_SAMESITE === "none" ? "none" : "lax";

const guestIdCookieOptions: CookieOptions = {
  httpOnly: true, // JS에서 읽을 필요가 없다 — 서버만 식별용으로 사용
  // SameSite=None은 Secure 필수 — none일 때는 개발 환경이어도 secure를 켠다
  secure: process.env.NODE_ENV === "production" || guestCookieSameSite === "none",
  // 로컬: 프론트(:3000)와 백엔드(:4100)는 포트만 다른 "같은 사이트"라 Lax로 fetch에 실린다.
  sameSite: guestCookieSameSite,
  path: "/api/posts", // 좋아요 라우트에만 실려 가도록 범위를 좁힌다
  maxAge: 365 * 24 * 60 * 60 * 1000, // 1년
};

function paramId(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}

function readGuestId(req: Request): string | null {
  const value = req.cookies?.[GUEST_ID_COOKIE_NAME];
  return typeof value === "string" && GUEST_ID_PATTERN.test(value) ? value : null;
}

/** GET /api/posts/:postId/like — 🔓 내 좋아요 여부 + 전체 좋아요 수 */
export async function status(req: Request, res: Response, next: NextFunction) {
  try {
    const guestId = readGuestId(req);
    const identity: LikeIdentity | null = req.user
      ? { userId: req.user.id }
      : guestId
        ? { guestId }
        : null;

    const result = await getLikeStatus(paramId(req.params.postId), identity);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

/** POST /api/posts/:postId/like — 🔓 좋아요 토글 (로그인 유저는 계정, 비로그인은 guestId 쿠키 기준) */
export async function toggle(req: Request, res: Response, next: NextFunction) {
  try {
    let identity: LikeIdentity;

    if (req.user) {
      identity = { userId: req.user.id };
    } else {
      let guestId = readGuestId(req);
      if (!guestId) {
        // 첫 좋아요 — 서버가 랜덤 ID를 만들어 쿠키로 심는다 (클라이언트가 임의 ID를 지정할 수 없게)
        guestId = crypto.randomUUID();
        res.cookie(GUEST_ID_COOKIE_NAME, guestId, guestIdCookieOptions);
      }
      identity = { guestId };
    }

    const result = await toggleLike(paramId(req.params.postId), identity);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
