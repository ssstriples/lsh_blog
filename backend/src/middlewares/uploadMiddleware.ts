import { Request, Response, NextFunction } from "express";
import multer from "multer";
import { AppError } from "@/middlewares/errorHandler";
import { detectImageType } from "@/lib/imageSignature";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/**
 * 업로드 파일을 우선 메모리 버퍼로만 받는다.
 * 내용이 진짜 이미지인지 확인한 뒤에야 디스크에 쓰므로(services/uploadService.ts), 거절된 파일이 디스크에 남지 않는다.
 */
const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(new AppError("이미지 파일(jpeg, png, webp, gif)만 업로드할 수 있습니다.", 400));
      return;
    }
    cb(null, true);
  },
}).single("image");

/** multer 에러(MulterError)를 전역 에러 핸들러가 처리할 수 있는 AppError로 변환한다. */
export function uploadImageMiddleware(req: Request, res: Response, next: NextFunction): void {
  multerUpload(req, res, (err) => {
    if (!err) {
      // 🔐 클라이언트가 보낸 MIME 타입은 믿을 수 없다 — 실제 파일 내용(매직 넘버)이 이미지인지 서버가 직접 확인한다
      if (req.file && !detectImageType(req.file.buffer)) {
        next(new AppError("올바른 이미지 파일이 아닙니다. (jpeg, png, webp, gif만 가능)", 400));
        return;
      }
      next();
      return;
    }

    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      next(new AppError("이미지 파일은 5MB 이하만 업로드할 수 있습니다.", 400));
      return;
    }

    next(err instanceof AppError ? err : new AppError("파일 업로드 중 오류가 발생했습니다.", 400));
  });
}
