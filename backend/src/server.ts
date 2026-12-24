import dotenv from "dotenv";
dotenv.config({ quiet: true });

import { validateEnv } from "@/lib/validateEnv";
// 🔐 서버 시작 전 필수 환경변수 검증 (누락 시 즉시 종료)
validateEnv();

import { createApp } from "@/app";
import { logger } from "@/lib/logger";
import { getUploadDir, prepareUploadDir } from "@/lib/uploadStorage";

const PORT = process.env.PORT ? Number(process.env.PORT) : 4100;

try {
  logger.info(`🖼️  업로드 이미지 폴더: ${prepareUploadDir()}`);
} catch (err) {
  // eslint-disable-next-line no-console
  console.error(`❌ 업로드 폴더에 쓸 수 없습니다: ${getUploadDir()}\n   UPLOAD_DIR 경로와 폴더 권한을 확인하세요. (${(err as Error).message})`);
  process.exit(1);
}

const app = createApp();

app.listen(PORT, () => {
  logger.info(`🚀 서버가 http://localhost:${PORT} 에서 실행 중입니다.`);
});
