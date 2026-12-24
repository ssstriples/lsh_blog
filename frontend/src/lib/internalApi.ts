/**
 * Next.js **서버**가 백엔드를 호출할 때 붙이는 내부 호출 헤더 (서버 전용 — NEXT_PUBLIC이 아니라 브라우저로 나가지 않는다).
 *
 * 로그인·SSR/ISR은 방문자 브라우저가 아니라 Next 서버가 백엔드를 부르므로, 백엔드가 보는 IP는 항상 Next 서버 IP다.
 * 그러면 백엔드의 Rate Limit이 전 방문자를 한 명으로 취급한다(한 명이 로그인에 5번 실패하면 모두 잠긴다).
 * `INTERNAL_API_SECRET`(백엔드와 같은 값)이 있으면 비밀 헤더와 "진짜 방문자 IP"를 함께 보낸다 → 백엔드가 비밀값이 맞을 때만 그 IP를 신뢰한다.
 * (backend/src/lib/clientIp.ts 참고. 값이 없으면 헤더를 붙이지 않고 기존처럼 동작한다.)
 */
export function internalApiHeaders(request?: { headers: Headers }): Record<string, string> {
  const secret = process.env.INTERNAL_API_SECRET;
  if (!secret) return {};

  const headers: Record<string, string> = { "X-Internal-Secret": secret };
  const clientIp = request ? getVisitorIp(request.headers) : null;
  if (clientIp) headers["X-Client-IP"] = clientIp;
  return headers;
}

/** 방문자 IP — Vercel이 덮어쓰는(위조 불가) 헤더를 우선한다 */
function getVisitorIp(headers: Headers): string | null {
  const candidate =
    headers.get("x-vercel-forwarded-for") ??
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0] ??
    null;
  return candidate?.trim() || null;
}
