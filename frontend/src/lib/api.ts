import { internalApiHeaders } from "@/lib/internalApi";

/**
 * 백엔드 Express API 서버의 Base URL.
 * Next 서버와 백엔드가 같은 PC에 있으면 `INTERNAL_API_URL`(서버 전용, 예: http://localhost:4100)로 바로 부른다 —
 * 공개 주소를 쓰면 같은 PC끼리의 호출도 인터넷(Cloudflare)을 한 바퀴 돈다. 브라우저와, 값이 없는 서버는 공개 주소를 쓴다.
 */
export const API_BASE_URL =
  (typeof window === "undefined" && process.env.INTERNAL_API_URL) ||
  (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4100");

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

let pendingTokenRefresh: Promise<string | undefined> | null = null;

/** 세션을 다시 읽어 최신 Access Token을 받는다 (만료됐다면 이때 서버가 갱신한다). 동시에 여러 요청이 401을 받아도 한 번만 부른다. */
function fetchFreshAccessToken(): Promise<string | undefined> {
  pendingTokenRefresh ??= fetch("/api/auth/session")
    .then((res) => (res.ok ? res.json() : null))
    .then((session) => (session?.error ? undefined : session?.accessToken))
    .catch(() => undefined)
    .finally(() => {
      pendingTokenRefresh = null;
    });
  return pendingTokenRefresh;
}

/**
 * 백엔드 API 공용 fetch 헬퍼.
 * - accessToken이 있으면 Authorization 헤더에 자동으로 실어 보낸다.
 * - 브라우저에서 토큰을 실어 보냈는데 401이면, 절전에서 깨어난 탭처럼 토큰만 낡은 경우일 수 있어 새 토큰으로 한 번만 다시 보낸다.
 * - body가 FormData면 Content-Type을 비워둔다 (브라우저가 multipart boundary를 직접 채워야 함).
 * - 응답이 실패(success: false)면 ApiError를 throw한다 (호출부에서 try/catch로 처리).
 */
export async function apiFetch<T>(
  path: string,
  options: RequestInit & { accessToken?: string } = {},
): Promise<T> {
  const { accessToken, headers, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && rest.body instanceof FormData;

  const send = (token: string | undefined) =>
    fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        // 서버(SSR/ISR/메타데이터)에서 호출할 때만 내부 호출 헤더가 붙는다 — 브라우저에서는 env가 없어 빈 객체
        ...(typeof window === "undefined" ? internalApiHeaders() : {}),
        ...headers,
      },
    });

  let res = await send(accessToken);
  if (res.status === 401 && accessToken && typeof window !== "undefined") {
    const freshToken = await fetchFreshAccessToken();
    if (freshToken && freshToken !== accessToken) res = await send(freshToken);
  }

  const body = await res.json().catch(() => null);

  if (!res.ok || !body?.success) {
    // 우리 API의 응답 형식이 아니면 앞단 프록시가 대신 답한 것이다. 그 404를 그대로 믿으면
    // 백엔드가 잠깐 내려간 사이 멀쩡한 글이 "없는 글"로 캐시되므로 서버 장애(502)로 다룬다.
    if (body?.success !== false) throw new ApiError("서버에 연결하지 못했습니다. 잠시 후 다시 시도해주세요.", 502);
    throw new ApiError((body as ApiErrorBody).message, res.status);
  }

  return body.data as T;
}
