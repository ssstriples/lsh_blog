import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { AppError } from "@/middlewares/errorHandler";
import { REFRESH_TOKEN_COOKIE_MAX_AGE_MS, signRefreshToken, verifyRefreshToken } from "@/lib/jwt";

/**
 * 같은 토큰으로 거의 동시에 들어온 두 번째 요청을 "탈취"로 오판하지 않기 위한 유예 시간.
 * NextAuth는 서버 컴포넌트·API가 한 화면에서 동시에 세션을 읽을 때 같은 refreshToken으로 갱신을 두 번 시도할 수 있다.
 * 유예 시간 안의 재사용은 정상 경쟁(race)으로 보고 새 토큰을 한 번 더 발급한다. 이 시간이 지난 재사용만 탈취로 본다.
 */
const REUSE_GRACE_MS = 10_000;

const REUSE_MESSAGE = "리프레시 토큰이 유효하지 않습니다. 다시 로그인해주세요.";

/** 토큰 문자열과 DB 원장에 넣을 행을 만든다 (저장은 호출부가 한다). 같은 familyId면 같은 회전 체인이다. */
function buildRefreshToken(userId: string, familyId: string) {
  const jti = crypto.randomUUID();
  return {
    token: signRefreshToken({ sub: userId, jti }),
    record: { id: jti, userId, familyId, expiresAt: new Date(Date.now() + REFRESH_TOKEN_COOKIE_MAX_AGE_MS) },
  };
}

/** 로그인 시 — 새 체인의 첫 리프레시 토큰을 발급하고 DB 원장에 기록한다. */
export async function issueRefreshToken(userId: string) {
  const { token, record } = buildRefreshToken(userId, crypto.randomUUID());
  await prisma.refreshToken.create({ data: record });
  return { token };
}

/**
 * 리프레시 토큰을 검증하고 새 토큰으로 회전한다.
 * - 서명/만료 불량, DB에 없음, 만료 → 401
 * - 이미 폐기된 토큰의 재사용(유예 시간 초과) → family 전체 폐기 + 401
 * - 계정이 정지/탈퇴 상태 → family 폐기 + 401
 */
export async function rotateRefreshToken(rawToken: string) {
  let payload;
  try {
    payload = verifyRefreshToken(rawToken);
  } catch {
    throw new AppError(REUSE_MESSAGE, 401);
  }

  const stored = await prisma.refreshToken.findUnique({ where: { id: payload.jti } });
  if (!stored || stored.userId !== payload.sub || stored.expiresAt < new Date()) {
    throw new AppError(REUSE_MESSAGE, 401);
  }

  // 유예는 "체인이 아직 살아 있을 때"만 준다 — 회전 직후 로그아웃했다면 살아 있는 토큰이 없으므로 옛 토큰도 거부된다
  const withinGrace =
    stored.rotatedAt !== null &&
    Date.now() - stored.rotatedAt.getTime() <= REUSE_GRACE_MS &&
    (await prisma.refreshToken.count({ where: { familyId: stored.familyId, revokedAt: null } })) > 0;
  if (stored.revokedAt && !withinGrace) {
    // 🚨 폐기된 토큰이 다시 왔다(로그아웃·정지 후, 또는 회전 후 유예 시간 초과) → 정상 사용자와 탈취자가 같은 토큰을 갖고 있다는 뜻. 체인 전체를 끊는다.
    await revokeFamily(stored.familyId);
    logger.warn(`[보안] 리프레시 토큰 재사용 감지 — family 폐기 (user ${stored.userId}, family ${stored.familyId})`);
    throw new AppError(REUSE_MESSAGE, 401);
  }
  // (회전된 지 유예 시간 안이면 동시 갱신 경쟁으로 보고 아래에서 같은 체인으로 새 토큰을 발급한다)

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || user.deletedAt || user.status === "SUSPENDED") {
    await revokeFamily(stored.familyId);
    throw new AppError("계정을 사용할 수 없습니다. 다시 로그인해주세요.", 401);
  }

  // 조건부 업데이트 — 이미 다른 요청이 폐기했다면 count가 0이지만(유예 시간 안의 경쟁) 에러가 아니다.
  // 폐기와 새 토큰 기록은 한 트랜잭션이어야 한다 — 그 사이에 들어온 동시 요청이 "살아 있는 토큰이 없는 체인"으로 오판하지 않도록.
  const next = buildRefreshToken(user.id, stored.familyId);
  await prisma.$transaction([
    prisma.refreshToken.updateMany({ where: { id: stored.id, revokedAt: null }, data: { revokedAt: new Date(), rotatedAt: new Date() } }),
    prisma.refreshToken.create({ data: next.record }),
  ]);
  return { user, refreshToken: next.token };
}

/** 같은 로그인에서 이어진 토큰 전체 폐기 (재사용 감지, 로그아웃) */
export async function revokeFamily(familyId: string) {
  await prisma.refreshToken.updateMany({ where: { familyId, revokedAt: null }, data: { revokedAt: new Date() } });
}

/** 로그아웃 — 토큰이 유효하지 않아도 에러 없이 끝낸다 (이미 로그아웃된 상태와 구분할 필요가 없다) */
export async function revokeByRawToken(rawToken: string | undefined) {
  if (!rawToken) return;
  try {
    const { jti } = verifyRefreshToken(rawToken);
    const stored = await prisma.refreshToken.findUnique({ where: { id: jti }, select: { familyId: true } });
    if (stored) await revokeFamily(stored.familyId);
  } catch {
    // 서명이 틀렸거나 만료된 토큰 — 폐기할 것이 없다
  }
}

/** 계정 정지·탈퇴 시 그 사용자의 모든 세션을 끊는다 */
export async function revokeAllForUser(userId: string) {
  await prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
}

/** 만료된 지 하루 지난 행 정리 — 로그인 때 기회적으로 실행해 별도 스케줄러 없이 테이블이 무한정 커지지 않게 한다 */
export async function purgeExpiredRefreshTokens() {
  await prisma.refreshToken.deleteMany({ where: { expiresAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });
}
