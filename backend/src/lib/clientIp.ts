import crypto from "crypto";
import net from "net";
import type { Request } from "express";

/**
 * 🔐 "진짜 클라이언트 IP" 판단
 *
 * 로그인·SSR/ISR 호출은 브라우저가 아니라 **Next.js 서버**가 백엔드를 부른다 → 백엔드가 보는 IP는 모든 사용자가 같은 Next 서버 IP다.
 * 그대로 두면 Rate Limit이 전 사용자에게 공유된다 (공격자 한 명이 5번 실패하면 모두 로그인 불가).
 *
 * 그래서 Next 서버가 `X-Internal-Secret`(둘이 공유하는 비밀값)과 `X-Client-IP`(방문자 IP)를 함께 보내면,
 * **비밀값이 정확히 맞을 때만** 그 IP를 신뢰한다. 비밀값이 없거나 틀리면 `req.ip`(Express가 trust proxy 설정으로 계산한 값)를 쓴다.
 * (일반 `X-Forwarded-For`를 직접 믿지 않는 원칙은 그대로 — 아래 헤더는 비밀값을 아는 서버만 보낼 수 있다.)
 */
const SECRET_HEADER = "x-internal-secret";
const CLIENT_IP_HEADER = "x-client-ip";

function secretMatches(provided: unknown): boolean {
  const expected = process.env.INTERNAL_API_SECRET;
  if (!expected || typeof provided !== "string") return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b); // 길이가 다르면 timingSafeEqual이 예외를 던지므로 먼저 비교
}

/** Next.js 서버가 보낸 (비밀값이 일치하는) 내부 호출인지 */
export function isInternalRequest(req: Pick<Request, "headers">): boolean {
  return secretMatches(req.headers[SECRET_HEADER]);
}

/** Rate Limit·조회수 중복 방지에 쓰는 클라이언트 IP */
export function getClientIp(req: Pick<Request, "headers" | "ip" | "socket">): string {
  if (isInternalRequest(req)) {
    const forwarded = req.headers[CLIENT_IP_HEADER];
    if (typeof forwarded === "string" && net.isIP(forwarded.trim()) !== 0) return forwarded.trim();
  }
  return req.ip ?? req.socket?.remoteAddress ?? "unknown";
}
