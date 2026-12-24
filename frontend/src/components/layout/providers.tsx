"use client";

import { useState } from "react";
import { SessionProvider } from "next-auth/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { SessionGuard } from "@/components/layout/session-guard";

/** 세션을 다시 읽는 주기(초) — lib/auth.ts의 REFRESH_LEEWAY_MS(5분)보다 짧아야 화면의 Access Token이 만료되지 않는다. */
const SESSION_POLL_SECONDS = 4 * 60;

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <SessionProvider refetchInterval={SESSION_POLL_SECONDS} refetchWhenOffline={false}>
      <SessionGuard />
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </SessionProvider>
  );
}
