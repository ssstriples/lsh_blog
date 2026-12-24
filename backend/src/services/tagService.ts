import { prisma } from "@/lib/prisma";

/**
 * GET /api/tags — 공개 글에 쓰인 태그만, 공개 글 수가 많은 순으로 (공개)
 * 임시저장·삭제된 글에만 쓰인 태그는 이름 자체가 비공개 정보일 수 있으므로 내려주지 않는다.
 */
export async function listTags() {
  const tags = await prisma.tag.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { posts: { where: { post: { status: "PUBLISHED", deletedAt: null } } } } },
    },
  });

  return tags
    .map(({ _count, ...tag }) => ({ ...tag, postCount: _count.posts }))
    .filter((tag) => tag.postCount > 0)
    .sort((a, b) => b.postCount - a.postCount);
}
