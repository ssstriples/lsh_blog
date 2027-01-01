import { Request, Response, NextFunction } from "express";
import { AppError } from "@/middlewares/errorHandler";
import { withdrawSchema } from "@/schemas/authSchema";
import { withdrawAccount } from "@/services/accountService";

/** DELETE /api/users/me — 🔒 본인 탈퇴 (비밀번호 재확인) */
export async function withdraw(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = withdrawSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? "입력값이 올바르지 않습니다.", 400);
    }

    const result = await withdrawAccount(req.user!.id, parsed.data);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
