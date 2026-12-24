import { sanitizePostHtml } from "@/lib/sanitizeHtml";
import { Prisma, PostStatus } from "@prisma/client";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { escapeLike } from "@/lib/escapeLike";
import { AppError } from "@/middlewares/errorHandler";
import { generateUniqueSlug } from "@/lib/slug";
import { hashIp } from "@/lib/ip";
import type {
  CreatePostInput,
  UpdatePostInput,
  ListPostsQuery,
  ManagePostsQuery,
  SearchPostsQuery,
} from "@/schemas/postSchema";

const POST_LIST_SELECT = {
  id: true,
  title: true,
  slug: true,
  thumbnailUrl: true,
  status: true,
  viewCount: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true, // 사이트맵 lastmod, OG article:modified_time, JSON-LD dateModified
  author: { select: { id: true, name: true } },
  category: { select: { id: true, name: true, slug: true } },
  tags: { select: { tag: { select: { id: true, name: true, slug: true } } } },
} satisfies Prisma.PostSelect;

/** 게시글 본문(HTML)의 XSS·화면 속임 위험 요소를 제거한다 (규칙은 lib/sanitizeHtml.ts). */
export function sanitizeContent(html: string): string {
  return sanitizePostHtml(html);
}

/** 태그 이름에서 slug를 만든다. 한글은 보존하고, 남는 글자가 없으면(예: "😀", "C#" 등 특수문자뿐) 이름 해시로 대체한다. */
function toTagSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-가-힣]/g, "");
  return base || `tag-${crypto.createHash("sha1").update(name).digest("hex").slice(0, 8)}`;
}

/**
 * 태그 이름 배열을 받아 존재하지 않으면 생성(upsert)하고 PostTag 연결용 데이터를 반환한다.
 * slug가 unique라서 서로 다른 이름이 같은 slug가 되면(예: "C#"과 "C" → "c") 두 번째 생성이 unique 위반(500)으로 실패한다.
 * 그래서 새로 만들 때 slug가 이미 쓰이고 있으면 이름 해시를 붙여 충돌을 피한다.
 */
async function upsertTags(tagNames: string[]) {
  const uniqueNames = [...new Set(tagNames.map((t) => t.trim()).filter(Boolean))];
  const tags = [];

  // 순차 처리 — 같은 요청 안에서 slug가 겹치는 두 태그가 동시에 생성되며 충돌하는 것을 막는다
  for (const name of uniqueNames) {
    const existing = await prisma.tag.findUnique({ where: { name } });
    if (existing) {
      tags.push(existing);
      continue;
    }

    let slug = toTagSlug(name);
    if (await prisma.tag.findUnique({ where: { slug }, select: { id: true } })) {
      slug = `${slug}-${crypto.createHash("sha1").update(name).digest("hex").slice(0, 6)}`;
    }
    tags.push(await prisma.tag.upsert({ where: { name }, update: {}, create: { name, slug } }));
  }

  return tags;
}

/** 존재하지 않는 카테고리 id는 DB 외래키 에러(500) 대신 400으로 안내한다 */
async function assertCategoryExists(categoryId: string | null | undefined) {
  if (!categoryId) return;
  const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
  if (!category) throw new AppError("존재하지 않는 카테고리입니다.", 400);
}

export async function createPost(authorId: string, input: CreatePostInput) {
  const slug = input.slug ?? (await generateUniqueSlug(input.title));

  if (input.slug) {
    const existing = await prisma.post.findUnique({ where: { slug: input.slug } });
    if (existing) {
      throw new AppError("이미 사용 중인 슬러그입니다.", 409);
    }
  }

  await assertCategoryExists(input.categoryId);
  const tags = input.tags ? await upsertTags(input.tags) : [];
  const status = input.status ?? "DRAFT";

  const post = await prisma.post.create({
    data: {
      title: input.title,
      slug,
      content: sanitizeContent(input.content),
      thumbnailUrl: input.thumbnailUrl ?? null,
      categoryId: input.categoryId ?? null,
      status,
      publishedAt: status === "PUBLISHED" ? new Date() : null,
      authorId, // ⚠️ 요청 바디가 아닌, 인증된 사용자 ID로 서버에서 강제 설정
      tags: { create: tags.map((tag) => ({ tagId: tag.id })) },
    },
    select: POST_LIST_SELECT,
  });

  return post;
}

/**
 * 리소스 소유권 검증에서 사용 — 게시글의 authorId만 가볍게 조회
 * 삭제된(deletedAt) 글은 "없는 글"(null → 404)로 취급한다: 관리자가 강제 삭제한 글을 작성자가 다시 수정/삭제하지 못하게 한다.
 */
export async function getPostAuthorId(postId: string): Promise<string | null> {
  const post = await prisma.post.findFirst({ where: { id: postId, deletedAt: null }, select: { authorId: true } });
  return post?.authorId ?? null;
}

export async function updatePost(postId: string, input: UpdatePostInput) {
  const data: Prisma.PostUpdateInput = {};

  if (input.title !== undefined) data.title = input.title;
  if (input.content !== undefined) data.content = sanitizeContent(input.content);
  if (input.thumbnailUrl !== undefined) data.thumbnailUrl = input.thumbnailUrl;
  if (input.categoryId !== undefined) {
    await assertCategoryExists(input.categoryId);
    data.category = input.categoryId ? { connect: { id: input.categoryId } } : { disconnect: true };
  }

  if (input.slug !== undefined) {
    const existing = await prisma.post.findFirst({
      where: { slug: input.slug, NOT: { id: postId } },
    });
    if (existing) throw new AppError("이미 사용 중인 슬러그입니다.", 409);
    data.slug = input.slug;
  }

  if (input.status !== undefined) {
    data.status = input.status;
    if (input.status === "PUBLISHED") {
      const current = await prisma.post.findUnique({ where: { id: postId }, select: { publishedAt: true } });
      if (!current?.publishedAt) data.publishedAt = new Date();
    }
  }

  if (input.tags !== undefined) {
    const tags = await upsertTags(input.tags);
    data.tags = {
      deleteMany: {},
      create: tags.map((tag) => ({ tagId: tag.id })),
    };
  }

  const post = await prisma.post.update({
    where: { id: postId },
    data,
    select: POST_LIST_SELECT,
  });

  return post;
}

export async function updatePostStatus(postId: string, status: PostStatus) {
  const current = await prisma.post.findUnique({ where: { id: postId }, select: { publishedAt: true } });

  const post = await prisma.post.update({
    where: { id: postId },
    data: {
      status,
      publishedAt: status === "PUBLISHED" && !current?.publishedAt ? new Date() : undefined,
    },
    select: POST_LIST_SELECT,
  });

  return post;
}

/** 소프트 삭제 — 실제로 레코드를 지우지 않고 deletedAt만 채운다. */
export async function softDeletePost(postId: string) {
  await prisma.post.update({ where: { id: postId }, data: { deletedAt: new Date() } });
}

export async function listPosts(query: ListPostsQuery) {
  const { page, limit, category, tag, q, sort, authorId } = query;

  const where: Prisma.PostWhereInput = {
    deletedAt: null,
    status: "PUBLISHED",
    ...(category ? { category: { slug: category } } : {}),
    ...(tag ? { tags: { some: { tag: { slug: tag } } } } : {}),
    ...(authorId ? { authorId } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: escapeLike(q), mode: "insensitive" } },
            { content: { contains: escapeLike(q), mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const orderBy: Prisma.PostOrderByWithRelationInput =
    sort === "popular" ? { viewCount: "desc" } : { publishedAt: "desc" };

  const [posts, totalCount] = await Promise.all([
    prisma.post.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      select: POST_LIST_SELECT,
    }),
    prisma.post.count({ where }),
  ]);

  return {
    posts,
    pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) },
  };
}

/** 본문 HTML에서 태그를 걷어낸 순수 텍스트 (검색 결과 미리보기용) */
function htmlToText(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** 검색어 주변 텍스트를 잘라 미리보기(excerpt)를 만든다. 본문에 없으면(제목만 일치) 본문 앞부분. */
function buildExcerpt(html: string, q: string, radius = 60): string {
  const text = htmlToText(html);
  const index = text.toLowerCase().indexOf(q.toLowerCase());
  if (index === -1) return text.slice(0, radius * 2) + (text.length > radius * 2 ? "…" : "");

  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + q.length + radius);
  return (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
}

/**
 * GET /api/search — 제목+본문 ILIKE 검색 (공개 글만)
 * Prisma `contains` + `mode: "insensitive"`가 Postgres `ILIKE '%q%'`로 변환된다.
 * ⚠️ 본문은 HTML이라 태그/속성 이름(예: "class")에도 걸릴 수 있다 — 규모가 커지면 순수 텍스트 컬럼이나
 *    Postgres 전문 검색(tsvector)으로 바꾸는 것을 고려한다.
 */
export async function searchPosts(query: SearchPostsQuery) {
  const { q, page, limit } = query;

  const where: Prisma.PostWhereInput = {
    deletedAt: null,
    status: "PUBLISHED",
    OR: [
      { title: { contains: escapeLike(q), mode: "insensitive" } },
      { content: { contains: escapeLike(q), mode: "insensitive" } },
    ],
  };

  const [rows, totalCount] = await Promise.all([
    prisma.post.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: { ...POST_LIST_SELECT, content: true },
    }),
    prisma.post.count({ where }),
  ]);

  // 본문 전체는 응답에서 빼고, 검색어 주변 미리보기만 내려준다.
  const posts = rows.map(({ content, ...post }) => ({ ...post, excerpt: buildExcerpt(content, q) }));

  return {
    q,
    posts,
    pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) },
  };
}

/** 마이페이지 — 본인 글 전체 (DRAFT 포함, 제목 검색/상태 필터) */
export async function listMyPosts(authorId: string, query: ManagePostsQuery) {
  const { page, limit, q, status } = query;

  const where: Prisma.PostWhereInput = {
    authorId,
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(q ? { title: { contains: escapeLike(q), mode: "insensitive" } } : {}),
  };

  const [posts, totalCount] = await Promise.all([
    prisma.post.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: POST_LIST_SELECT,
    }),
    prisma.post.count({ where }),
  ]);

  return {
    posts,
    pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) },
  };
}

/** 관리자 모더레이션 — 전체 게시글 (작성자 무관, DRAFT 포함, 삭제된 글 제외) */
export async function listAllPostsForAdmin(query: ManagePostsQuery) {
  const { page, limit, q, status } = query;

  const where: Prisma.PostWhereInput = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: escapeLike(q), mode: "insensitive" } },
            { author: { name: { contains: escapeLike(q), mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [posts, totalCount] = await Promise.all([
    prisma.post.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        viewCount: true,
        createdAt: true,
        author: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.post.count({ where }),
  ]);

  return {
    posts,
    pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) },
  };
}

/** 특정 작성자의 공개 글만 (다른 유저가 볼 수 있는 프로필 페이지용) */
export async function listPostsByAuthor(authorId: string, query: ListPostsQuery) {
  return listPosts({ ...query, authorId });
}

/**
 * GET /api/posts/:slug — 공개 글 상세 (읽기 전용)
 * ⚠️ 여기서 조회수를 올리지 않는다. 상세 페이지는 Next.js 서버가 ISR로 대신 호출하므로(요청 IP = Next 서버),
 * 여기서 세면 "Next 서버 1명"만 카운트되고 실제 방문자는 캐시된 페이지만 받아 집계되지 않는다.
 * 메타데이터/OG 이미지/RSS 생성용 호출도 조회로 잡히면 안 된다. 조회는 브라우저가 recordPostView로 보낸다.
 */
export async function getPostBySlug(slug: string) {
  const post = await prisma.post.findFirst({
    where: { slug, deletedAt: null, status: "PUBLISHED" },
    select: {
      ...POST_LIST_SELECT,
      content: true,
    },
  });

  if (!post) {
    throw new AppError("게시글을 찾을 수 없습니다.", 404);
  }

  return post;
}

/**
 * POST /api/posts/:id/view — 브라우저가 상세 페이지를 열었을 때 직접 보내는 조회 기록
 * 동일 IP는 PostView 유니크 제약([postId, ipHash])으로 한 번만 센다.
 */
export async function recordPostView(postId: string, clientIp: string) {
  const post = await prisma.post.findFirst({
    where: { id: postId, deletedAt: null, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!post) throw new AppError("게시글을 찾을 수 없습니다.", 404);

  try {
    // 한 트랜잭션으로 묶는다 — 증가만 실패하면 그 방문자는 유니크 제약 때문에 영영 집계되지 않는다.
    // 증가는 raw SQL로 한다 — prisma.post.update는 조회수만 올려도 updatedAt(@updatedAt)을 바꿔서
    // 사이트맵 lastmod·"수정일"·"내가 쓴 글" 정렬이 조회할 때마다 흔들린다.
    await prisma.$transaction([
      prisma.postView.create({ data: { postId, ipHash: hashIp(clientIp) } }),
      prisma.$executeRaw`UPDATE "posts" SET "viewCount" = "viewCount" + 1 WHERE "id" = ${postId}`,
    ]);
  } catch (err) {
    // 유니크 제약 위반(이미 조회한 IP)은 정상 — 조회수는 그대로 둔다
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { counted: false };
    }
    throw err;
  }
  return { counted: true };
}

/**
 * GET /api/posts/feed — RSS·사이트맵용 최신 공개 글 (본문 대신 평문 요약 + 수정 시각)
 * 목록 API와 달리 excerpt를 함께 내려줘, 피드 생성 시 글마다 상세를 다시 조회하지 않게 한다.
 */
export async function listFeedPosts(limit: number) {
  const rows = await prisma.post.findMany({
    where: { deletedAt: null, status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    take: limit,
    select: { ...POST_LIST_SELECT, content: true },
  });

  return rows.map(({ content, ...post }) => {
    const text = htmlToText(content);
    return { ...post, excerpt: text.length > 200 ? `${text.slice(0, 200)}…` : text };
  });
}

/** 소유권 검증 없이 id로 게시글 상세를 가져올 때 사용 (수정 화면 진입 시 등) */
export async function getPostById(postId: string) {
  const post = await prisma.post.findFirst({
    where: { id: postId, deletedAt: null },
    select: { ...POST_LIST_SELECT, content: true },
  });

  if (!post) {
    throw new AppError("게시글을 찾을 수 없습니다.", 404);
  }

  return post;
}
