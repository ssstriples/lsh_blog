/**
 * 파일 내용의 첫 바이트(매직 넘버)로 실제 이미지 형식을 판별한다.
 * multer의 `file.mimetype`은 클라이언트가 보내는 헤더라 위조할 수 있다 (예: HTML 파일을 image/png로 속여 업로드).
 * 허용 형식(jpeg/png/gif/webp)과 정확히 일치하는 시그니처만 통과시킨다. SVG는 스크립트를 담을 수 있어 처음부터 허용하지 않는다.
 */
export type DetectedImageType = "image/jpeg" | "image/png" | "image/gif" | "image/webp";

const startsWith = (buf: Buffer, bytes: number[], offset = 0) => bytes.every((b, i) => buf[offset + i] === b);

export function detectImageType(buf: Buffer): DetectedImageType | null {
  if (buf.length < 12) return null;
  if (startsWith(buf, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(buf, [0x47, 0x49, 0x46, 0x38]) && (buf[4] === 0x37 || buf[4] === 0x39) && buf[5] === 0x61) return "image/gif"; // GIF87a / GIF89a
  if (startsWith(buf, [0x52, 0x49, 0x46, 0x46]) && startsWith(buf, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp"; // RIFF....WEBP
  return null;
}
