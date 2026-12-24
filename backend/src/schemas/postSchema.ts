import { z } from "zod";

/**
 * 게시글 생성 입력 검증
 * - authorId는 여기 포함하지 않는다 — 컨트롤러에서 req.user.id로 서버가 강제 설정한다.
 */
/** slug로 쓸 수 없는 값 — /api/posts 의 고정 경로(feed, upload-image), 프론트의 고정 경로(/posts/new)와 겹친다 */
export const RESERVED_POST_SLUGS = ["feed", "upload-image", "new"];
export const MAX_POST_SLUG_LENGTH = 100;

/**
 * 썸네일은 우리 Cloudinary 계정(`https://res.cloudinary.com/<CLOUD_NAME>/…`)에 올린 이미지만 허용한다.
 * 임의 외부 URL을 허용하면 ① next/image가 허용하지 않은 도메인이라 목록 화면이 깨지고 ② 독자의 IP를 수집하는 추적 이미지로 쓸 수 있다.
 * (업로드 API가 돌려주는 secure_url 형식이 정확히 이것이다.)
 */
const thumbnailUrlSchema = z
  .string()
  .max(500, "썸네일 URL이 너무 깁니다.")
  .url("올바른 이미지 URL이 아닙니다.")
  .refine((value) => {
    try {
      const url = new URL(value);
      const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
      return (
        url.protocol === "https:" &&
        url.hostname === "res.cloudinary.com" &&
        Boolean(cloudName) &&
        url.pathname.startsWith(`/${cloudName}/`)
      );
    } catch {
      return false;
    }
  }, "썸네일은 업로드한 이미지(Cloudinary)만 사용할 수 있습니다.");

export const createPostSchema = z.object({
  title: z.string().trim().min(1, "제목을 입력해주세요.").max(200, "제목은 200자 이내여야 합니다."),
  content: z.string().min(1, "본문을 입력해주세요."),
  slug: z
    .string()
    .trim()
    .min(1, "슬러그를 입력해주세요.")
    .max(MAX_POST_SLUG_LENGTH, "슬러그는 100자 이내여야 합니다.")
    .regex(/^[a-z0-9-]+$/, "슬러그는 영문 소문자, 숫자, 하이픈(-)만 사용할 수 있습니다.")
    .refine((value) => !RESERVED_POST_SLUGS.includes(value), "사용할 수 없는 슬러그입니다.")
    .optional(), // 없으면 title로 자동 생성
  thumbnailUrl: thumbnailUrlSchema.optional().nullable(),
  categoryId: z.string().cuid().optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(30, "태그는 30자 이내여야 합니다.")).max(10, "태그는 최대 10개까지 가능합니다.").optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional().default("DRAFT"),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;

/**
 * 게시글 수정 입력 검증 — 모든 필드 선택적 (부분 업데이트)
 * ⚠️ Zod 4에서는 `.partial()`을 해도 `.default()`가 살아남아, status를 안 보내면 "DRAFT"로
 * 채워진다 (= 제목만 고쳐도 발행글이 비공개로 바뀜). 그래서 status는 default 없이 다시 정의한다.
 */
export const updatePostSchema = createPostSchema
  .extend({ status: z.enum(["DRAFT", "PUBLISHED"]) })
  .partial();

export type UpdatePostInput = z.infer<typeof updatePostSchema>;

export const updatePostStatusSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

export type UpdatePostStatusInput = z.infer<typeof updatePostStatusSchema>;

/** 게시글 목록 조회 쿼리 검증 */
export const listPostsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
  category: z.string().trim().optional(),
  tag: z.string().trim().optional(),
  q: z.string().trim().max(100, "검색어는 100자 이내여야 합니다.").optional(),
  sort: z.enum(["latest", "popular"]).optional().default("latest"),
  authorId: z.string().cuid().optional(),
});

export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;

/** GET /api/search 쿼리 — 검색어 필수 */
export const searchPostsQuerySchema = z.object({
  // `error`: q가 아예 없을 때(undefined) Zod 기본 영어 메시지 대신 보여줄 문구
  q: z
    .string({ error: "검색어를 입력해주세요." })
    .trim()
    .min(1, "검색어를 입력해주세요.")
    .max(100, "검색어는 100자 이내여야 합니다."),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export type SearchPostsQuery = z.infer<typeof searchPostsQuerySchema>;

/** GET /api/posts/feed 쿼리 — RSS는 최근 20개, 사이트맵은 최대 50개씩 */
export const feedQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

/** 마이페이지/관리자 목록 쿼리 — 공개 목록과 달리 DRAFT도 보이므로 상태 필터를 받는다. */
export const managePostsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  q: z.string().trim().optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
});

export type ManagePostsQuery = z.infer<typeof managePostsQuerySchema>;
