import { Request, Response, NextFunction } from "express";
import { AppError } from "@/middlewares/errorHandler";
import { verifyAccessToken } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";

export interface AuthUser {
  id: string;
  role: "ADMIN" | "USER";
}

// Express Request에 user 속성을 추가하기 위한 타입 확장
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/**
 * Authorization: Bearer <accessToken> 헤더를 검증하고,
 * 성공 시 req.user에 { id, role }을 채워 넣는다.
 * 토큰이 없거나 유효하지 않으면 401을 반환한다.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("로그인이 필요합니다.", 401);
  }

  const token = authHeader.slice("Bearer ".length);

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    throw new AppError("토큰이 유효하지 않거나 만료되었습니다.", 401);
  }
}

/**
 * 로그인은 되어있지 않아도 되지만, 되어있다면 req.user를 채워주는 선택적 인증.
 * (예: 게스트도 쓸 수 있는 댓글/좋아요에서, 로그인 유저는 계정 기준으로 처리하는 경우)
 * ⚠️ 토큰이 "없으면" 비로그인이지만, 토큰이 "있는데 무효면" 401이다. 만료된 회원을 조용히 게스트로 취급하면
 *    회원 댓글이 "닉네임과 비밀번호가 필요합니다"로 거절되거나 좋아요가 게스트 몫으로 한 번 더 집계된다.
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice("Bearer ".length);
    try {
      const payload = verifyAccessToken(token);
      req.user = { id: payload.sub, role: payload.role };
    } catch {
      throw new AppError("토큰이 유효하지 않거나 만료되었습니다.", 401);
    }
  }

  next();
}

/**
 * 쓰기(작성/수정/업로드)와 소유권 검증 라우트용 — 계정이 지금도 사용 가능한지 DB에서 다시 확인한다.
 * Access Token은 발급 시점의 정보라, 관리자가 정지(SUSPENDED)해도 만료(15분)까지는 유효하다.
 * (Refresh는 이미 정지 계정을 거부하므로, 이 미들웨어로 "남은 15분" 동안의 쓰기를 막는다.)
 * role도 DB의 현재 값으로 덮어쓴다 — 강등된 관리자가 남은 토큰으로 requireOwnership의 ADMIN 예외를 쓰지 못하게 한다.
 * requireAuth 이후, requireOwnership 이전에 사용해야 함.
 */
export async function requireActiveUser(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { role: true, status: true, deletedAt: true },
    });
    if (!user || user.deletedAt) throw new AppError("로그인이 필요합니다.", 401);
    if (user.status === "SUSPENDED") {
      throw new AppError("정지된 계정입니다. 관리자에게 문의해주세요.", 403);
    }
    req.user!.role = user.role;
    next();
  } catch (err) {
    next(err);
  }
}

/** 관리자 전용 라우트에 사용. requireAuth 이후에 사용해야 함. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (req.user?.role !== "ADMIN") {
    throw new AppError("관리자만 접근할 수 있습니다.", 403);
  }
  next();
}

/**
 * 관리자 라우트용 — JWT의 role은 발급 시점(최대 15분 전) 값이라, 관리자를 강등·정지·삭제해도 토큰이 살아있는 동안 권한이 남는다.
 * 그래서 DB에서 "지금도 활성 관리자인지" 다시 확인한다. requireAuth, requireAdmin 이후에 사용해야 함.
 */
export async function requireActiveAdmin(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { role: true, status: true, deletedAt: true },
    });
    if (!user || user.deletedAt || user.status === "SUSPENDED" || user.role !== "ADMIN") {
      throw new AppError("관리자만 접근할 수 있습니다.", 403);
    }
    next();
  } catch (err) {
    next(err);
  }
}
