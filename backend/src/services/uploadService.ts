import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { detectImageType } from "@/lib/imageSignature";
import { IMAGE_EXTENSIONS, UPLOAD_URL_PREFIX, getUploadDir } from "@/lib/uploadStorage";
import { AppError } from "@/middlewares/errorHandler";

/**
 * 디스크에 항상 남겨 둘 여유 공간 (1GB, 작은 디스크는 전체의 10%).
 * 회원 누구나 업로드할 수 있어 디스크가 가득 찰 수 있는데, 같은 디스크를 쓰는 PostgreSQL까지 멈추므로 그 전에 업로드만 거절한다.
 */
const MIN_FREE_BYTES = 1024 ** 3;

async function assertEnoughSpace(dir: string): Promise<void> {
  const { bavail, blocks, bsize } = await fs.statfs(dir);
  if (bavail * bsize < Math.min(MIN_FREE_BYTES, blocks * bsize * 0.1)) {
    throw new AppError("서버 저장 공간이 부족해 이미지를 올릴 수 없습니다. 관리자에게 문의해주세요.", 507);
  }
}

/** 이미지 버퍼를 디스크에 저장하고, 글에 넣을 주소(`/uploads/…`)를 돌려준다. */
export async function saveImage(buffer: Buffer): Promise<string> {
  const type = detectImageType(buffer);
  if (!type) throw new AppError("올바른 이미지 파일이 아닙니다. (jpeg, png, webp, gif만 가능)", 400);

  const root = getUploadDir();
  await assertEnoughSpace(root);

  // 한 폴더에 파일이 끝없이 쌓이지 않도록 연/월로 나눈다. 이름은 추측할 수 없는 UUID(원본 파일명은 쓰지 않는다)
  const now = new Date();
  const folder = [String(now.getUTCFullYear()), String(now.getUTCMonth() + 1).padStart(2, "0")];
  const fileName = `${crypto.randomUUID()}.${IMAGE_EXTENSIONS[type]}`;
  const filePath = path.join(root, ...folder, fileName);

  await fs.mkdir(path.dirname(filePath), { recursive: true });
  try {
    await fs.writeFile(filePath, buffer, { flag: "wx" });
  } catch (err) {
    await fs.rm(filePath, { force: true }).catch(() => undefined); // 쓰다 만 파일을 남기지 않는다
    throw err;
  }
  return [UPLOAD_URL_PREFIX, ...folder, fileName].join("/");
}
