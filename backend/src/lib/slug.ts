import slugify from "slugify";
import { prisma } from "@/lib/prisma";
import { MAX_POST_SLUG_LENGTH, RESERVED_POST_SLUGS } from "@/schemas/postSchema";

/** 충돌 시 붙는 접미사("-" + 4자, 최후에는 "-" + 13자리 시각)까지 합쳐도 최대 길이를 넘지 않도록 남겨두는 여유 */
const SUFFIX_ROOM = 14;

/**
 * 제목으로부터 URL-safe slug를 생성한다.
 * 직접 입력한 slug와 같은 규칙(길이 제한, 예약어)을 지킨다 — 어기면 글을 열 수 없거나 이후 수정이 400으로 막힌다.
 * 예약어이거나 이미 존재하는 slug와 충돌하면 뒤에 랜덤 접미사를 붙여 유니크하게 만든다.
 */
export async function generateUniqueSlug(title: string): Promise<string> {
  const base =
    slugify(title, { lower: true, strict: true, trim: true })
      .slice(0, MAX_POST_SLUG_LENGTH - SUFFIX_ROOM)
      .replace(/-+$/, "") || "post";
  const withRandomSuffix = () => `${base}-${Math.random().toString(36).slice(2, 6)}`;

  let candidate = RESERVED_POST_SLUGS.includes(base) ? withRandomSuffix() : base;
  let suffix = 0;

  // 최대 20번까지 충돌 확인 (사실상 거의 1~2번 안에 끝남)
  while (suffix < 20) {
    const existing = await prisma.post.findUnique({ where: { slug: candidate } });
    if (!existing) return candidate;

    suffix += 1;
    candidate = withRandomSuffix();
  }

  // 극단적인 경우를 대비한 fallback
  return `${base}-${Date.now()}`;
}
