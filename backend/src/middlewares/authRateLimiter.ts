import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import type { Request } from "express";
import { getClientIp } from "@/lib/clientIp";

/** IP 기준 키 — IPv6는 /56 단위로 묶는다(주소만 바꿔 우회하는 것 방지). 내부 호출이면 Next 서버가 전달한 진짜 방문자 IP를 쓴다. */
const ipKey = (req: Request) => ipKeyGenerator(getClientIp(req));

/**
 * 회원가입 Rate Limiter — 1시간에 5회 (대량 가입/봇 방지)
 */
export const signupRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: ipKey,
  message: {
    success: false,
    message: "회원가입 시도가 너무 많습니다. 1시간 후 다시 시도해주세요.",
  },
});

/** 회원 탈퇴 — 계정당 15분에 실패 10회까지 (남은 Access Token으로 비밀번호를 대입하는 것 방지). requireAuth 뒤에 둔다. */
export const withdrawRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `withdraw:${req.user!.id}`,
  message: {
    success: false,
    message: "비밀번호 확인을 너무 많이 시도했습니다. 잠시 후 다시 시도해주세요.",
  },
});

/**
 * 로그인 Rate Limiter ① — **방문자 IP** 기준, 15분에 10회 실패까지 (한 곳에서 여러 계정을 찔러보는 공격 방지)
 * 성공한 요청은 카운트에서 제외(skipSuccessfulRequests)하여 정상 로그인은 제한에 걸리지 않는다.
 * 로그인은 Next 서버가 대신 호출하므로 INTERNAL_API_SECRET이 설정돼야 방문자 IP를 구분할 수 있다(lib/clientIp.ts).
 */
export const loginIpRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: ipKey,
  message: {
    success: false,
    message: "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해주세요.",
  },
});

/**
 * 로그인 Rate Limiter ② — **계정(이메일)** 기준, 15분에 10회 실패까지
 * IP를 바꿔가며(분산) 한 계정의 비밀번호를 대입하는 공격을 막는다. IP와 무관하게 그 계정으로의 실패 횟수를 센다.
 * (트레이드오프: 공격자가 남의 계정에 일부러 실패를 쌓아 15분간 그 계정의 로그인을 막을 수 있다 — 비밀번호 추측 방어를 우선한다.)
 */
export const loginAccountRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase().slice(0, 254) : "";
    return email ? `acct:${email}` : `ip:${ipKey(req)}`;
  },
  message: {
    success: false,
    message: "이 계정에 대한 로그인 시도가 너무 많습니다. 잠시 후 다시 시도해주세요.",
  },
});
