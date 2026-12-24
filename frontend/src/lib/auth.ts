import NextAuth, { CredentialsSignin, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { API_BASE_URL } from "@/lib/api";
import { internalApiHeaders } from "@/lib/internalApi";
import type { AuthUser, LoginErrorCode, LoginResponseData, RefreshResponseData } from "@/types/auth";

/** Access Token 만료 15분 — 백엔드(backend/src/lib/jwt.ts)의 만료시간과 반드시 동일해야 한다. */
const ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000;

/**
 * 만료 몇 분 전부터 미리 갱신할지. 브라우저는 SESSION_POLL_SECONDS(components/layout/providers.tsx, 4분)마다 세션을 다시 읽으므로,
 * 이 값이 그보다 길면 탭을 떠나지 않고 오래 글을 써도 화면이 가진 토큰이 만료되지 않는다.
 */
const REFRESH_LEEWAY_MS = 5 * 60 * 1000;

/**
 * 로그인 실패 이유를 화면까지 전달하는 에러.
 * Auth.js는 authorize()가 던진 일반 Error를 전부 "Configuration"으로 바꿔 숨기고, CredentialsSignin의 `code`만 signIn() 결과로 내보낸다.
 */
class LoginError extends CredentialsSignin {
  constructor(code: LoginErrorCode) {
    super();
    this.code = code;
  }
}

function toLoginErrorCode(status: number): LoginErrorCode {
  if (status === 400 || status === 401) return "invalid";
  if (status === 403) return "suspended";
  if (status === 429) return "rate_limited";
  return "unavailable";
}

type RefreshResult =
  | { status: "ok"; accessToken: string; refreshToken: string }
  /** 서버가 거부함(만료·폐기·재사용 감지·정지) — 다시 로그인해야 한다 */
  | { status: "rejected" }
  /** 서버에 닿지 못함·5xx — 세션 문제가 아니므로 다음 요청 때 다시 시도한다 */
  | { status: "unavailable" };

/** 리프레시 토큰은 1회용(회전)이다 — 응답에 새 refreshToken이 오므로 NextAuth JWT에 반드시 교체 저장한다. */
async function refreshAccessToken(refreshToken: string): Promise<RefreshResult> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: "POST",
      // ⚠️ 서버 사이드(Node.js) fetch만 가능한 방식: 브라우저 fetch는 Cookie 헤더를 직접
      // 설정할 수 없지만, Next.js 서버(이 파일)에서 실행되는 fetch는 가능하다.
      // NextAuth JWT에 안전하게 보관해둔 refreshToken 값을 쿠키 형태로 재구성해 보낸다.
      headers: { Cookie: `refreshToken=${refreshToken}`, ...internalApiHeaders() },
    });

    if (res.status === 401) return { status: "rejected" };

    const body = await res.json();
    if (!res.ok || !body?.success) return { status: "unavailable" };

    const data = body.data as RefreshResponseData;
    return { status: "ok", accessToken: data.accessToken, refreshToken: data.refreshToken };
  } catch {
    return { status: "unavailable" };
  }
}

const createAuthConfig = (refreshLeewayMs: number): NextAuthConfig => ({
  session: { strategy: "jwt" },
  events: {
    /**
     * 로그아웃 시 백엔드의 리프레시 토큰 체인도 폐기한다.
     * 이걸 하지 않으면 NextAuth 쿠키만 지워질 뿐, 탈취된 refreshToken은 7일 동안 계속 유효하다.
     */
    async signOut(message) {
      const refreshToken = "token" in message ? (message.token?.refreshToken as string | undefined) : undefined;
      if (!refreshToken) return;
      try {
        await fetch(`${API_BASE_URL}/api/auth/logout`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...internalApiHeaders() },
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        // 백엔드에 닿지 못해도 로컬 로그아웃은 진행한다 (토큰은 만료 시 자동 무효)
      }
    },
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "이메일", type: "email" },
        password: { label: "비밀번호", type: "password" },
      },
      async authorize(credentials, request) {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;

        if (!email || !password) return null;

        const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
          method: "POST",
          // 방문자 IP를 함께 보내 백엔드 로그인 Rate Limit이 "방문자별"로 동작하게 한다 (lib/internalApi.ts)
          headers: { "Content-Type": "application/json", ...internalApiHeaders(request) },
          body: JSON.stringify({ email, password }),
        }).catch(() => {
          throw new LoginError("unavailable");
        });

        const body = await res.json().catch(() => null);

        if (!res.ok || !body?.success) throw new LoginError(toLoginErrorCode(res.status));

        const data = body.data as LoginResponseData;

        // authorize()의 반환값이 그대로 jwt() 콜백의 `user` 인자로 전달된다.
        return {
          id: data.user.id,
          email: data.user.email,
          name: data.user.name,
          role: data.user.role,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      // 최초 로그인 시점 — authorize()가 반환한 값을 토큰에 저장
      if (user) {
        const u = user as unknown as AuthUser & { accessToken: string; refreshToken: string };
        token.accessToken = u.accessToken;
        token.refreshToken = u.refreshToken;
        token.accessTokenExpires = Date.now() + ACCESS_TOKEN_TTL_MS;
        token.user = { id: u.id, email: u.email, name: u.name, role: u.role };
        return token;
      }

      // 이미 거부된 세션은 다시 시도해도 살아나지 않는다 (components/layout/session-guard.tsx가 재로그인을 안내)
      if (token.error) return token;

      // Access Token이 아직 충분히 유효하면 그대로 반환
      if (Date.now() < (token.accessTokenExpires as number) - refreshLeewayMs) {
        return token;
      }

      // 만료되었거나 곧 만료되면 Refresh Token으로 재발급 시도
      const refreshed = await refreshAccessToken(token.refreshToken as string);
      if (refreshed.status === "unavailable") return token;
      if (refreshed.status === "rejected") {
        return { ...token, error: "RefreshAccessTokenError" as const };
      }

      return {
        ...token,
        accessToken: refreshed.accessToken,
        refreshToken: refreshed.refreshToken, // 회전된 새 토큰으로 교체 (이전 토큰은 서버에서 폐기됨)
        accessTokenExpires: Date.now() + ACCESS_TOKEN_TTL_MS,
      };
    },
    async session({ session, token }) {
      return {
        ...session,
        user: token.user as AuthUser,
        accessToken: token.accessToken as string,
        error: token.error as string | undefined,
      };
    },
  },
});

/** 라우트 핸들러(/api/auth/*)와 proxy.ts용 — 갱신된 토큰을 응답 쿠키에 저장할 수 있다. */
export const { handlers, auth } = NextAuth(createAuthConfig(REFRESH_LEEWAY_MS));

/**
 * 서버 컴포넌트·서버 액션용. 여기서는 Auth.js가 쿠키를 다시 쓰지 못해, 토큰을 회전하면 새 토큰이 버려지고
 * 브라우저에는 이미 폐기된 옛 토큰이 남는다(10초 뒤 재사용으로 감지되어 로그아웃). 그래서 미리 갱신하지 않는다.
 */
export const { auth: readSession } = NextAuth(createAuthConfig(0));
