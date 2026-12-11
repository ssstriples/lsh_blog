import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { getClientIp, isInternalRequest } from "@/lib/clientIp";

/**
 * 전역 Rate Limiter
 *
 * 동일 IP에서 15분 동안 RATE_LIMIT_MAX(기본 300)회 초과 요청 시 429(Too Many Requests) 응답.
 * 글 목록·좋아요·댓글·조회 기록 등 화면 하나가 API를 여러 번 부르므로 100회는 정상 독자도 걸릴 만큼 빡빡해 300으로 잡았다.
 * 로그인처럼 더 엄격하게 제한이 필요한 라우트는 별도의 rate limiter를
 * (예: authRateLimiter) 라우트 레벨에서 추가로 적용합니다.
 */
export const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15분
  limit: Number(process.env.RATE_LIMIT_MAX) > 0 ? Number(process.env.RATE_LIMIT_MAX) : 300,
  standardHeaders: true, // RateLimit-* 헤더로 클라이언트에 남은 요청 수 안내
  legacyHeaders: false,
  // Next.js 서버(SSR/ISR·메타데이터)의 호출은 방문자 한 명이 아니라 사이트 전체의 트래픽이라 개인 한도를 적용하지 않는다.
  // (비밀 헤더를 아는 서버만 해당 — lib/clientIp.ts. 방문자 개인의 남용은 각 라우트의 전용 limiter와 브라우저 직접 호출 한도가 막는다.)
  skip: (req) => isInternalRequest(req),
  keyGenerator: (req) => ipKeyGenerator(getClientIp(req)),
  message: {
    success: false,
    message: "너무 많은 요청을 보냈습니다. 잠시 후 다시 시도해주세요.",
  },
});
