import jwt, { SignOptions, VerifyOptions } from "jsonwebtoken";

export interface AccessTokenPayload {
  sub: string; // userId
  role: "ADMIN" | "USER";
}

export interface RefreshTokenPayload {
  sub: string; // userId
  /** 리프레시 토큰 한 장의 고유 ID — DB(RefreshToken.id)와 1:1 대응해 폐기·회전·재사용 감지에 쓴다 */
  jti: string;
}

const ACCESS_TOKEN_EXPIRES_IN = "15m";
const REFRESH_TOKEN_EXPIRES_IN = "7d";

/**
 * 🔐 알고리즘을 고정한다 — 검증 쪽에서 `algorithms`를 지정하지 않으면 토큰 헤더의 alg를 따라가는 구현 실수(alg 혼동)가 생길 수 있다.
 * issuer를 넣어 이 서비스가 발급한 토큰만 받아들인다 (다른 서비스와 시크릿을 실수로 공유해도 토큰이 섞이지 않는다).
 */
const JWT_ALGORITHM = "HS256" as const;
const JWT_ISSUER = "lsh_blog";
const verifyOptions: VerifyOptions = { algorithms: [JWT_ALGORITHM], issuer: JWT_ISSUER };

export function signAccessToken(payload: AccessTokenPayload): string {
  const secret = process.env.JWT_ACCESS_SECRET as string;
  const options: SignOptions = { expiresIn: ACCESS_TOKEN_EXPIRES_IN, algorithm: JWT_ALGORITHM, issuer: JWT_ISSUER };
  return jwt.sign(payload, secret, options);
}

export function signRefreshToken(payload: RefreshTokenPayload): string {
  const secret = process.env.JWT_REFRESH_SECRET as string;
  const options: SignOptions = { expiresIn: REFRESH_TOKEN_EXPIRES_IN, algorithm: JWT_ALGORITHM, issuer: JWT_ISSUER };
  return jwt.sign(payload, secret, options);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const secret = process.env.JWT_ACCESS_SECRET as string;
  return jwt.verify(token, secret, verifyOptions) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const secret = process.env.JWT_REFRESH_SECRET as string;
  const payload = jwt.verify(token, secret, verifyOptions) as Partial<RefreshTokenPayload>;
  // jti가 없는 토큰은 DB에서 추적할 수 없다 (회전 도입 전에 발급된 토큰) → 거부하고 다시 로그인하게 한다
  if (typeof payload.sub !== "string" || typeof payload.jti !== "string") {
    throw new Error("jti 없는 리프레시 토큰");
  }
  return { sub: payload.sub, jti: payload.jti };
}

/** 쿠키 만료 시간(ms) — REFRESH_TOKEN_EXPIRES_IN(7d)과 반드시 일치시켜야 함 */
export const REFRESH_TOKEN_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
