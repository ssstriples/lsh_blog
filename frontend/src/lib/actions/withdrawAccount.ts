"use server";

import { revalidatePath } from "next/cache";
import { revalidatePostPages } from "@/lib/actions/revalidatePost";
import { ApiError, apiFetch } from "@/lib/api";
import { readSession } from "@/lib/auth";

export type WithdrawResult = { ok: true } | { ok: false; message: string };

/**
 * 회원 탈퇴 + 캐시 무효화를 서버에서 한 번에 처리한다.
 * 브라우저가 탈퇴 API를 부른 뒤 캐시를 따로 지우면, 그사이 탭이 닫히거나 세션이 끊겼을 때
 * 캐시된 글 상세에 예전 닉네임이 계속 남는다.
 */
export async function withdrawAccount(password: string): Promise<WithdrawResult> {
  const session = await readSession();
  if (!session?.user || session.error) {
    return { ok: false, message: "로그인이 만료되었습니다. 다시 로그인해주세요." };
  }

  let slugs: string[];
  try {
    const data = await apiFetch<{ slugs: string[] }>("/api/users/me", {
      method: "DELETE",
      body: JSON.stringify({ password }),
      accessToken: session.accessToken,
    });
    slugs = data.slugs;
  } catch (err) {
    return {
      ok: false,
      message: err instanceof ApiError ? err.message : "탈퇴를 처리하지 못했습니다. 잠시 후 다시 시도해주세요.",
    };
  }

  await revalidatePostPages(slugs);
  revalidatePath(`/users/${session.user.id}`);
  return { ok: true };
}
