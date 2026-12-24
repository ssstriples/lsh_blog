import { Router, type RequestHandler } from "express";
import {
  create,
  update,
  updateStatus,
  remove,
  list,
  detail,
  detailById,
  recordView,
  feed,
  uploadPostImage,
} from "@/controllers/postController";
import { list as listComments, create as createComment } from "@/controllers/commentController";
import { status as likeStatus, toggle as toggleLike } from "@/controllers/likeController";
import { requireAuth, optionalAuth, requireActiveUser } from "@/middlewares/authMiddleware";
import { requireOwnership } from "@/middlewares/ownershipMiddleware";
import { uploadImageMiddleware } from "@/middlewares/uploadMiddleware";
import { commentRateLimiter } from "@/middlewares/commentRateLimiter";
import { likeRateLimiter } from "@/middlewares/likeRateLimiter";
import { uploadRateLimiter, postCreateRateLimiter, searchRateLimiter, viewRateLimiter } from "@/middlewares/abuseRateLimiter";
import { getPostAuthorId } from "@/services/postService";

const router = Router();

const ownershipCheck = requireOwnership((req) => getPostAuthorId(req.params.id as string));

/** 목록에 검색어(q)가 붙으면 /api/search와 같은 비싼 ILIKE 쿼리가 되므로 검색 한도를 함께 적용한다 */
const limitWhenSearching: RequestHandler = (req, res, next) =>
  req.query.q ? searchRateLimiter(req, res, next) : next();

// 🔓 공개 — "/feed"는 "/:slug"보다 먼저 등록해야 slug로 해석되지 않는다
router.get("/", limitWhenSearching, list);
router.get("/feed", feed);
router.get("/:slug", detail);
// 조회 기록은 브라우저가 직접 보낸다 (상세 GET은 ISR/메타데이터용 서버 호출도 받으므로 세지 않음)
router.post("/:id/view", viewRateLimiter, recordView);

// 💬 댓글 — 조회는 공개, 작성은 로그인 유저 또는 게스트(닉네임+비밀번호). 스팸 방지 10회/1분
router.get("/:postId/comments", listComments);
router.post("/:postId/comments", commentRateLimiter, optionalAuth, createComment);

// ❤️ 좋아요 — 로그인 유저는 계정 기준, 비로그인은 guestId 쿠키 기준으로 1번만
router.get("/:postId/like", optionalAuth, likeStatus);
router.post("/:postId/like", likeRateLimiter, optionalAuth, toggleLike);

// 🔒 로그인 필요 — 생성은 누구나, authorId는 서버가 req.user.id로 강제 설정
// (쓰기 라우트는 requireActiveUser로 정지 계정을 토큰 만료 전에도 차단)
router.post("/", requireAuth, requireActiveUser, postCreateRateLimiter, create);

// 🔒 로그인 유저 누구나 — 에디터 이미지 업로드 (Cloudinary)
router.post("/upload-image", requireAuth, requireActiveUser, uploadRateLimiter, uploadImageMiddleware, uploadPostImage);

// 🔑 로그인 + 소유권 검증 (본인 글만, ADMIN 예외)
// 수정 화면 진입용 조회 — DRAFT도 내려주므로 반드시 소유권 검증 뒤에 둔다
router.get("/:id/edit", requireAuth, requireActiveUser, ownershipCheck, detailById);
router.patch("/:id", requireAuth, requireActiveUser, ownershipCheck, update);
router.patch("/:id/status", requireAuth, requireActiveUser, ownershipCheck, updateStatus);
router.delete("/:id", requireAuth, requireActiveUser, ownershipCheck, remove);

export default router;
