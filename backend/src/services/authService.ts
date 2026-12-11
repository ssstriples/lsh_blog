import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/middlewares/errorHandler";
import { signAccessToken } from "@/lib/jwt";
import { issueRefreshToken, purgeExpiredRefreshTokens } from "@/services/refreshTokenService";
import { logger } from "@/lib/logger";
import type { SignupInput, LoginInput } from "@/schemas/authSchema";

const BCRYPT_SALT_ROUNDS = 12;

/**
 * 존재하지 않는 이메일에도 실제 계정과 같은 시간이 걸리도록 비교해 보는 "유효한 형식의" 더미 해시 (cost 12, 60자).
 * ⚠️ 형식이 틀린 해시(길이≠60)를 쓰면 bcryptjs가 해시 계산 없이 즉시 false를 반환해 지연이 생기지 않는다.
 */
const DUMMY_PASSWORD_HASH = "$2b$12$4NlkYGE5R7H4GrHJnbAhUOLs8JIgsdl/fbYlb9WqfPX35.KFTfjGu";

export async function signupUser(input: SignupInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });

  if (existing) {
    // 409: 이미 사용 중인 이메일
    throw new AppError("이미 사용 중인 이메일입니다.", 409);
  }

  const hashedPassword = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      password: hashedPassword,
      name: input.name,
      // role, status는 스키마 기본값(USER, ACTIVE) 사용 — 클라이언트가 임의로 지정 불가
    },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  });

  logger.info(`회원가입 성공: ${user.email} (${user.id})`);

  return user;
}

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  // 🔐 이메일 열거(enumeration) 공격 방지:
  // "이메일이 없음"과 "비밀번호가 틀림"을 구분하지 않고 동일한 메시지/타이밍으로 응답한다.
  const genericInvalidCredentials = (): never => {
    logger.warn(`로그인 실패: ${input.email}`);
    throw new AppError("이메일 또는 비밀번호가 올바르지 않습니다.", 401);
  };

  // 탈퇴(soft delete)한 계정은 "없는 계정"과 똑같이 취급한다
  if (!user || user.deletedAt || !user.password) {
    await bcrypt.compare(input.password, DUMMY_PASSWORD_HASH); // 실제 비교와 비슷한 지연
    return genericInvalidCredentials();
  }

  // 🔐 비밀번호를 먼저 확인한다 — 정지 여부를 비밀번호 없이 이메일만으로 알아낼 수 없게 한다
  const isPasswordValid = await bcrypt.compare(input.password, user.password);
  if (!isPasswordValid) return genericInvalidCredentials();

  if (user.status === "SUSPENDED") {
    logger.warn(`정지된 계정 로그인 시도: ${user.email} (${user.id})`);
    throw new AppError("이용이 정지된 계정입니다. 문의사항은 관리자에게 연락해주세요.", 403);
  }

  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const { token: refreshToken } = await issueRefreshToken(user.id);

  // 만료된 토큰 행 정리 (실패해도 로그인에는 영향 없음)
  purgeExpiredRefreshTokens().catch((err) => logger.warn(`리프레시 토큰 정리 실패: ${String(err)}`));

  logger.info(`로그인 성공: ${user.email} (${user.id})`);

  return {
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
    accessToken,
    refreshToken,
  };
}
