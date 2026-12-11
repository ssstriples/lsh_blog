import { Router } from "express";
import { requireAuth, requireAdmin, requireActiveAdmin } from "@/middlewares/authMiddleware";
import { adminListAllPosts, adminForceDeletePost } from "@/controllers/postController";
import { create as createCategory, update as updateCategory, remove as removeCategory } from "@/controllers/categoryController";
import { adminList as adminListComments, adminRemove as adminRemoveComment } from "@/controllers/commentController";
import { dashboard, listUsers, changeUserStatus } from "@/controllers/adminController";
import { status as aiStatus, draft as aiDraft } from "@/controllers/aiController";
import { aiDraftRateLimiter } from "@/middlewares/aiRateLimiter";

const router = Router();

// 🛡️ 이 라우터의 모든 경로: 로그인(JWT) → 관리자 role(JWT) → 지금도 활성 관리자인지(DB 재확인)
// (라우트마다 미들웨어를 반복하다 빠뜨리는 실수를 막기 위해 라우터 전체에 한 번만 건다)
router.use(requireAuth, requireAdmin, requireActiveAdmin);

// 🛡️ 관리자 전용 — AI 초안 생성 (호출마다 비용 발생 → 관리자 한정 + 1시간 10회)
router.get("/ai/status", aiStatus);
router.post("/ai/draft", aiDraftRateLimiter, aiDraft);

// 🛡️ 관리자 전용 — 대시보드 통계
router.get("/dashboard", dashboard);

// 🛡️ 관리자 전용 — 회원 관리 (목록 / 정지·해제)
router.get("/users", listUsers);
router.patch("/users/:id/status", changeUserStatus);

// 🛡️ 관리자 전용 — 모더레이션 목적 (소유권과 무관하게 전체 게시글 접근/삭제)
router.get("/posts", adminListAllPosts);
router.delete("/posts/:id", adminForceDeletePost);

// 🛡️ 관리자 전용 — 댓글 모더레이션 (전체 조회 / 소유권 무관 강제 삭제)
router.get("/comments", adminListComments);
router.delete("/comments/:id", adminRemoveComment);

// 🛡️ 관리자 전용 — 카테고리 생성/수정/삭제 (조회는 /api/categories에서 공개)
router.post("/categories", createCategory);
router.patch("/categories/:id", updateCategory);
router.delete("/categories/:id", removeCategory);

export default router;
