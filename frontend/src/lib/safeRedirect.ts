/**
 * 로그인 후 이동할 주소(callbackUrl)를 **사이트 내부 경로**로만 제한한다 (오픈 리다이렉트 방지).
 *
 * `?callbackUrl=https://evil.com` 같은 링크를 피해자에게 보내면, 정상 로그인 화면에서 로그인한 직후 피싱 사이트로 이동시킬 수 있다.
 * 허용: `/`로 시작하는 단일 슬래시 경로 (`/posts/abc?x=1`).
 * 거부: 절대 URL(`https://…`, `javascript:`), 프로토콜 상대 URL(`//evil.com`), 백슬래시 우회(`/\evil.com`), 제어문자/줄바꿈 포함.
 */
export function safeRedirectPath(value: string | null | undefined, fallback = "/"): string {
  if (!value) return fallback;
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback; // 브라우저는 \ 를 / 로 해석하고, 탭/개행은 무시한다
  return value;
}
