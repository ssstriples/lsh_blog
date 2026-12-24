export type UserRole = "ADMIN" | "USER";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

/** 로그인 실패 이유 — lib/auth.ts가 정하고 로그인 화면이 문구로 바꾼다 */
export type LoginErrorCode = "invalid" | "suspended" | "rate_limited" | "unavailable";

export interface LoginResponseData {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface SignupResponseData {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface RefreshResponseData {
  accessToken: string;
  /** 리프레시 토큰은 사용할 때마다 새 값으로 회전된다 — 응답의 값으로 반드시 교체해야 한다 */
  refreshToken: string;
}
