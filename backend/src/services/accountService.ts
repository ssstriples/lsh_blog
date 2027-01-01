import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { AppError } from "@/middlewares/errorHandler";
import type { WithdrawInput } from "@/schemas/authSchema";

/** 탈퇴한 회원이 남긴 공개 글·댓글에 표시되는 이름 */
const WITHDRAWN_USER_NAME = "탈퇴한 회원";

/**
 * DELETE /api/users/me — 회원 탈퇴.
 * 글·댓글이 계정을 참조하므로 행을 지우지 않고 **개인정보만 지운다**. 공개 글과 댓글은 "탈퇴한 회원" 이름으로 남는다.
 * - 이메일은 unique라 비워 둘 수 없어 받을 수 없는 주소(.invalid)로 바꾼다 → 원래 이메일로 다시 가입할 수 있다.
 * - 비공개(DRAFT) 글은 탈퇴 후 아무도 볼 수 없으므로 함께 삭제한다.
 * - 관리자는 탈퇴할 수 없다 (실수로 관리자가 사라지는 것 방지 — 강등은 DB에서 직접).
 *
 * @returns 작성자 이름이 바뀌어 캐시를 지워야 하는 공개 글 주소
 */
export async function withdrawAccount(userId: string, input: WithdrawInput) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: { role: true, password: true },
  });
  if (!user) throw new AppError("로그인이 필요합니다.", 401);
  if (user.role === "ADMIN") throw new AppError("관리자 계정은 탈퇴할 수 없습니다.", 403);

  // ⚠️ 401이 아니라 400 — 프론트는 401을 "토큰 만료"로 보고 새 토큰으로 다시 요청한다
  if (!user.password || !(await bcrypt.compare(input.password, user.password))) {
    throw new AppError("비밀번호가 올바르지 않습니다.", 400);
  }

  const now = new Date();
  const slugs = await prisma.$transaction(async (tx) => {
    // 조건부 업데이트 — 탈퇴 요청이 동시에 두 번 와도 한 번만 처리된다
    const { count } = await tx.user.updateMany({
      where: { id: userId, deletedAt: null, role: "USER" },
      data: {
        email: `withdrawn-${userId}@deleted.invalid`,
        name: WITHDRAWN_USER_NAME,
        password: null,
        provider: null,
        providerId: null,
        deletedAt: now,
      },
    });
    if (count === 0) throw new AppError("로그인이 필요합니다.", 401);

    await tx.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now } });
    await tx.post.updateMany({
      where: { authorId: userId, status: "DRAFT", deletedAt: null },
      data: { deletedAt: now },
    });
    const posts = await tx.post.findMany({
      where: { authorId: userId, status: "PUBLISHED", deletedAt: null },
      select: { slug: true },
    });
    return posts.map((post) => post.slug);
  });

  // 지운 이메일이 로그에 남지 않도록 id만 기록한다
  logger.info(`회원 탈퇴: ${userId}`);
  return { slugs };
}
