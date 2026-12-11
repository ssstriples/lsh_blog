import { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { logger } from "@/lib/logger";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode = 500, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

/**
 * 전역 에러 핸들러
 *
 * - 운영 환경에서는 스택 트레이스(내부 코드 구조)를 절대 클라이언트에 노출하지 않습니다.
 *   (스택 트레이스가 노출되면 공격자가 서버 내부 구조를 유추하는 단서가 될 수 있음)
 * - 에러는 winston 로거를 통해 서버 로그(파일/콘솔)에만 상세히 기록합니다.
 */
/** express.json()(body-parser)이 던지는 에러 — AppError가 아니어서 그대로 두면 500이 된다 */
const BODY_PARSER_ERRORS: Record<string, { status: number; message: string }> = {
  "entity.too.large": { status: 413, message: "요청 본문이 너무 큽니다." },
  "entity.parse.failed": { status: 400, message: "요청 본문의 JSON 형식이 올바르지 않습니다." },
};

export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const bodyParserError = BODY_PARSER_ERRORS[(err as { type?: string }).type ?? ""];
  if (bodyParserError) {
    logger.warn(`[${req.method} ${req.originalUrl}] ${err.message}`);
    res.status(bodyParserError.status).json({ success: false, message: bodyParserError.message });
    return;
  }

  // Prisma의 "대상 없음/제약 위반" 에러는 서버 오류(500)가 아니라 요청 문제이므로 알맞은 4xx로 응답한다 (내부 정보는 노출하지 않는다)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped: Record<string, { status: number; message: string }> = {
      P2025: { status: 404, message: "요청하신 리소스를 찾을 수 없습니다." },
      P2003: { status: 400, message: "연결된 대상이 존재하지 않습니다." },
      P2002: { status: 409, message: "이미 존재하는 값입니다." },
    };
    const hit = mapped[err.code];
    if (hit) {
      logger.warn(`[${req.method} ${req.originalUrl}] Prisma ${err.code}`);
      res.status(hit.status).json({ success: false, message: hit.message });
      return;
    }
  }

  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const isOperational = err instanceof AppError ? err.isOperational : false;

  logger.error(`[${req.method} ${req.originalUrl}] ${err.message}`, {
    stack: err.stack,
  });

  res.status(statusCode).json({
    success: false,
    message: isOperational ? err.message : "서버 내부 오류가 발생했습니다.",
  });
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    message: `요청하신 경로를 찾을 수 없습니다: ${req.originalUrl}`,
  });
}
