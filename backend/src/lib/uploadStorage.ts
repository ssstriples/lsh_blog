import fs from "fs";
import path from "path";
import type { DetectedImageType } from "@/lib/imageSignature";

/**
 * 업로드 이미지를 **서버 디스크**에 보관하는 규칙 (폴더 위치·주소 형식).
 *
 * - 저장 폴더: `UPLOAD_DIR`. 운영에서는 필수(validateEnv.ts) — 코드 폴더 밖에 두어야 재배포·재설치 때 지워지지 않고 백업하기 쉽다.
 *   개발에서 비우면 `backend/uploads`(gitignore 대상)를 쓴다.
 * - 주소: `/uploads/2026/12/<UUID>.png` 처럼 **도메인 없는 경로**를 글에 저장한다. 프론트(next.config.ts의 rewrites)가 백엔드로 전달한다.
 *   도메인을 박아 두면 주소를 바꿀 때 이미 쓴 글의 이미지가 모두 깨진다.
 */
export const UPLOAD_URL_PREFIX = "/uploads";

/** 확장자는 클라이언트가 보낸 파일명이 아니라 **실제 내용**(매직 넘버)으로 정한다 — `.html`로 저장될 수 없다 */
export const IMAGE_EXTENSIONS: Record<DetectedImageType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
};

/** 업로드 API가 만드는 주소와 정확히 같은 모양만 통과시킨다 (`..`, 외부 URL, 쿼리스트링 불가) */
const UPLOADED_IMAGE_PATH = /^\/uploads\/\d{4}\/\d{2}\/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|gif|webp)$/;

export function isUploadedImagePath(value: string): boolean {
  return UPLOADED_IMAGE_PATH.test(value);
}

export function getUploadDir(): string {
  return path.resolve(process.env.UPLOAD_DIR || "uploads");
}

/** 서버 시작 시 폴더를 만들고 쓰기 권한을 확인한다 — 첫 업로드 때가 아니라 기동할 때 실패를 알기 위해서다. */
export function prepareUploadDir(): string {
  const dir = getUploadDir();
  fs.mkdirSync(dir, { recursive: true });
  // 윈도우의 fs.access(W_OK)는 폴더 권한(ACL)을 보지 않으므로 실제로 써 본다
  const probe = path.join(dir, `.write-test-${process.pid}`);
  fs.writeFileSync(probe, "");
  fs.unlinkSync(probe);
  return dir;
}
