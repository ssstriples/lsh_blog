import { Router } from "express";
import { requireActiveUser, requireAuth } from "@/middlewares/authMiddleware";
import { withdrawRateLimiter } from "@/middlewares/authRateLimiter";
import { withdraw } from "@/controllers/accountController";
import { myPosts, postsByAuthor } from "@/controllers/postController";

const router = Router();

// 🔒 마이페이지 — 본인 글 목록 (DRAFT 포함)
router.get("/me/posts", requireAuth, myPosts);

// 🔒 회원 탈퇴 — 대상은 항상 토큰의 본인. 정지 계정은 탈퇴 후 같은 이메일로 재가입해 정지를 피하지 못하게 막는다
router.delete("/me", requireAuth, requireActiveUser, withdrawRateLimiter, withdraw);

// 🔓 특정 작성자의 공개 글 목록 (프로필 페이지용)
router.get("/:id/posts", postsByAuthor);

export default router;
