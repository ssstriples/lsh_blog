import { CorsOptions } from "cors";
import { logger } from "@/lib/logger";

/**
 * CORS 허용 출처(Origin) 설정
 *
 * `*`(모든 출처 허용) 대신, 환경변수 `CORS_ORIGIN`에 등록된 도메인만 명시적으로 허용합니다.
 * 여러 출처를 허용해야 한다면 쉼표(,)로 구분해서 등록합니다.
 * 예) CORS_ORIGIN=http://localhost:3000,https://lsh-blog.vercel.app
 */
const allowedOrigins = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean); // 빈 문자열이 "허용 출처"로 섞이지 않게

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    // origin이 없는 경우(Postman, curl, 서버 간 통신 — Next.js 서버의 SSR/로그인 호출 포함)는 허용.
    // 브라우저의 교차 출처 요청만 CORS로 막는 것이므로, 이 허용이 인증/인가를 우회시키지는 않는다 (쿠키 엔드포인트는 SameSite=Strict로 별도 보호).
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    // 에러를 던지면 errorHandler가 500으로 기록해 로그가 오염된다. 허용하지 않을 뿐이므로 CORS 헤더만 생략하고(브라우저가 차단) 경고만 남긴다.
    logger.warn(`CORS 차단: 허용 목록에 없는 출처 ${origin}`);
    callback(null, false);
  },
  credentials: true, // 쿠키(Refresh Token) 전송 허용
};
