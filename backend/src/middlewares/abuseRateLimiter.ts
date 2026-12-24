import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import type { Request } from "express";
import { getClientIp } from "@/lib/clientIp";

/**
 * 남용(abuse) 방지용 Rate Limiter 모음.
 * 회원가입이 열려 있어 "로그인한 사용자"도 신뢰할 수 없으므로, 비용이 드는 작업(업로드·글 작성)은 전역 한도(15분 300회)와 별개로
 * **계정 기준**으로 제한한다. (IP만 쓰면 계정을 여러 개 만들어 우회한다 — requireAuth 뒤에 둬야 req.user가 채워져 있다.)
 */
const byUserOrIp = (req: Request) => (req.user ? `user:${req.user.id}` : `ip:${ipKeyGenerator(getClientIp(req))}`);
const byIp = (req: Request) => ipKeyGenerator(getClientIp(req));

const common = { standardHeaders: true, legacyHeaders: false } as const;

/** 이미지 업로드 — 계정당 1시간 30장 (장당 최대 5MB → Cloudinary 용량·대역폭 소모 상한) */
export const uploadRateLimiter = rateLimit({
  ...common,
  windowMs: 60 * 60 * 1000,
  limit: 30,
  keyGenerator: byUserOrIp,
  message: { success: false, message: "이미지 업로드가 너무 많습니다. 1시간 후 다시 시도해주세요." },
});

/** 게시글 생성 — 계정당 1시간 20개 (스팸 글 대량 생성 방지). 수정/상태 변경은 제한하지 않는다. */
export const postCreateRateLimiter = rateLimit({
  ...common,
  windowMs: 60 * 60 * 1000,
  limit: 20,
  keyGenerator: byUserOrIp,
  message: { success: false, message: "게시글을 너무 많이 작성했습니다. 잠시 후 다시 시도해주세요." },
});

/**
 * 조회 기록 — IP당 1분 60회. 조회 한 건마다 DB 행이 생기므로(글×IP 유일) 한 곳에서 수백 글을 훑으며 행을 늘리는 것을 늦춘다.
 * 정상 독자는 글 하나를 열 때 한 번만 보낸다.
 */
export const viewRateLimiter = rateLimit({
  ...common,
  windowMs: 60 * 1000,
  limit: 60,
  keyGenerator: byIp,
  message: { success: false, message: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요." },
});

/** 검색 — IP당 1분 30회. `ILIKE '%q%'`는 본문 전체를 훑는 비싼 쿼리라 전역 한도보다 촘촘히 제한한다. */
export const searchRateLimiter = rateLimit({
  ...common,
  windowMs: 60 * 1000,
  limit: 30,
  keyGenerator: byIp,
  message: { success: false, message: "검색 요청이 너무 많습니다. 잠시 후 다시 시도해주세요." },
});
