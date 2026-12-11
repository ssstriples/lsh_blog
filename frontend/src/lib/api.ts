import { internalApiHeaders } from "@/lib/internalApi";

/** 백엔드 Express API 서버의 Base URL */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4100";

export interface ApiErrorBody {
  success: false;
  message: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/**
 * 백엔드 API 공용 fetch 헬퍼.
 * - accessToken이 있으면 Authorization 헤더에 자동으로 실어 보낸다.
 * - body가 FormData면 Content-Type을 비워둔다 (브라우저가 multipart boundary를 직접 채워야 함).
 * - 응답이 실패(success: false)면 ApiError를 throw한다 (호출부에서 try/catch로 처리).
 */
export async function apiFetch<T>(
  path: string,
  options: RequestInit & { accessToken?: string } = {},
): Promise<T> {
  const { accessToken, headers, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && rest.body instanceof FormData;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      // 서버(SSR/ISR/메타데이터)에서 호출할 때만 내부 호출 헤더가 붙는다 — 브라우저에서는 env가 없어 빈 객체
      ...(typeof window === "undefined" ? internalApiHeaders() : {}),
      ...headers,
    },
  });

  const body = await res.json().catch(() => null);

  if (!res.ok || !body?.success) {
    const message = (body as ApiErrorBody | null)?.message ?? "요청 처리 중 오류가 발생했습니다.";
    throw new ApiError(message, res.status);
  }

  return body.data as T;
}
