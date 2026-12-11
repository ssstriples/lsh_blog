import { Router } from "express";
import { search } from "@/controllers/postController";
import { searchRateLimiter } from "@/middlewares/abuseRateLimiter";

const router = Router();

// 🔓 공개 — 제목+본문 검색
router.get("/", searchRateLimiter, search);

export default router;
