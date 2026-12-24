"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { safeRedirectPath } from "@/lib/safeRedirect";
import type { LoginErrorCode } from "@/types/auth";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const LOGIN_ERROR_MESSAGES: Record<LoginErrorCode, string> = {
  invalid: "이메일 또는 비밀번호가 올바르지 않습니다.",
  suspended: "이용이 정지된 계정입니다. 관리자에게 문의해주세요.",
  rate_limited: "로그인 시도가 너무 많습니다. 15분 뒤에 다시 시도해주세요.",
  unavailable: "로그인하지 못했습니다. 잠시 후 다시 시도해주세요.",
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // 🔐 오픈 리다이렉트 방지: 사이트 내부 경로만 허용 (lib/safeRedirect.ts)
  const callbackUrl = safeRedirectPath(searchParams.get("callbackUrl"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setIsSubmitting(false);

    if (result?.error) {
      // 실패 이유는 result.error가 아니라 result.code에 담겨 온다 (lib/auth.ts의 LoginError)
      setError(LOGIN_ERROR_MESSAGES[result.code as LoginErrorCode] ?? LOGIN_ERROR_MESSAGES.unavailable);
      return;
    }

    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-16">
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>로그인</h1>
          </CardTitle>
          <CardDescription>이메일과 비밀번호를 입력해주세요.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-sm font-medium">
                이메일
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-sm font-medium">
                비밀번호
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" disabled={isSubmitting} className="mt-2">
              {isSubmitting ? "로그인 중..." : "로그인"}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            아직 계정이 없으신가요?{" "}
            <Link href="/signup" className="font-medium underline underline-offset-4">
              회원가입
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
