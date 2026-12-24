import express, { Router } from "express";
import { getUploadDir } from "@/lib/uploadStorage";
import { notFoundHandler } from "@/middlewares/errorHandler";

/**
 * GET /uploads/* — 업로드한 이미지 제공 (공개).
 *
 * 회원이 올린 파일이 우리 도메인에서 열리므로, 이미지가 아닌 것으로 해석될 여지를 없앤다:
 * 확장자는 서버가 정하고(uploadStorage.ts), helmet의 nosniff로 내용 추측을 막고, CSP sandbox로 직접 열어도 스크립트가 돌지 않게 한다.
 */
export function createUploadRouter(): Router {
  const router = Router();
  router.use(
    express.static(getUploadDir(), {
      index: false,
      redirect: false,
      dotfiles: "ignore",
      // 파일 이름이 UUID라 같은 주소의 내용이 바뀌는 일이 없다 → 오래 캐시해도 안전하다
      immutable: true,
      maxAge: "1y",
      setHeaders: (res) => {
        res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
      },
    }),
    notFoundHandler,
  );
  return router;
}
