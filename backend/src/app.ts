import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import { corsOptions } from "@/lib/cors";
import { prisma } from "@/lib/prisma";
import { globalRateLimiter } from "@/middlewares/rateLimiter";
import { errorHandler, notFoundHandler } from "@/middlewares/errorHandler";
import authRouter from "@/routes/authRoutes";
import postRouter from "@/routes/postRoutes";
import userRouter from "@/routes/userRoutes";
import adminRouter from "@/routes/adminRoutes";
import categoryRouter from "@/routes/categoryRoutes";
import tagRouter from "@/routes/tagRoutes";
import commentRouter from "@/routes/commentRoutes";
import searchRouter from "@/routes/searchRoutes";
import { createUploadRouter } from "@/routes/uploadRoutes";
import { UPLOAD_URL_PREFIX } from "@/lib/uploadStorage";

export function createApp() {
  const app = express();

  // 🔐 리버스 프록시(Railway 등) 뒤에서는 모든 요청의 소켓 IP가 프록시 주소가 된다 → Rate Limit이 전 사용자에게 공유되고 조회수 IP 중복 방지가 무력화된다.
  // TRUST_PROXY_HOPS = 서버 앞에 있는 "신뢰하는 프록시" 개수. 운영(NODE_ENV=production) 기본 1, 로컬 개발은 0(프록시 없음).
  // 실제보다 크게 잡으면 클라이언트가 X-Forwarded-For로 IP를 위조할 수 있으니 배포 환경에 맞는 값만 쓴다.
  const trustProxyHops = Number(
    process.env.TRUST_PROXY_HOPS ?? (process.env.NODE_ENV === "production" ? 1 : 0),
  );
  app.set("trust proxy", Number.isInteger(trustProxyHops) && trustProxyHops >= 0 ? trustProxyHops : 0);

  // 🔐 보안 헤더 (XSS, clickjacking 등 방지)
  app.use(helmet());

  // 🖼️ 업로드 이미지 — 전역 Rate Limit보다 먼저 둔다. 이미지 요청은 Next 서버를 거쳐 오므로 백엔드에는 모두 같은 IP로 보이고,
  // 한도를 적용하면 방문자 전체가 15분 300장을 나눠 쓰게 된다.
  app.use(UPLOAD_URL_PREFIX, createUploadRouter());

  // 🔐 CORS — 허용된 출처만 API 접근 가능
  app.use(cors(corsOptions));

  // 🔐 전역 Rate Limiting — 과도한 요청으로부터 서버 보호
  app.use(globalRateLimiter);

  // Body 파서
  // 기본 100kb는 코드 블록이 많은 긴 게시글(TipTap HTML)이나 AI 초안 참고 자료(한글 6만 자 ≈ 180KB)를
  // 담기에 부족하다. 상한을 넉넉히 두되, 넘으면 errorHandler가 413으로 응답한다.
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));

  // 쿠키 파서 — Refresh Token(HttpOnly Cookie) 읽기용
  app.use(cookieParser());

  // 헬스체크 라우트 (배포 환경에서 서버 생존 확인용, DB 연결도 함께 확인)
  app.get("/health", async (_req: Request, res: Response) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({ success: true, message: "OK", db: "connected" });
    } catch {
      res.status(503).json({ success: false, message: "DB 연결 실패", db: "disconnected" });
    }
  });

  app.use("/api/auth", authRouter);
  app.use("/api/posts", postRouter);
  app.use("/api/users", userRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/categories", categoryRouter);
  app.use("/api/tags", tagRouter);
  app.use("/api/comments", commentRouter);
  app.use("/api/search", searchRouter);

  // 404 핸들러 (등록된 라우트가 없을 때)
  app.use(notFoundHandler);

  // 전역 에러 핸들러 (반드시 마지막에 등록)
  app.use(errorHandler);

  return app;
}
