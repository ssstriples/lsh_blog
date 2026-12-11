import { Router } from "express";
import { signup, login, refresh, logout } from "@/controllers/authController";
import { signupRateLimiter, loginIpRateLimiter, loginAccountRateLimiter } from "@/middlewares/authRateLimiter";

const router = Router();

router.post("/signup", signupRateLimiter, signup);
router.post("/login", loginIpRateLimiter, loginAccountRateLimiter, login);
router.post("/refresh", refresh);
router.post("/logout", logout);

export default router;
