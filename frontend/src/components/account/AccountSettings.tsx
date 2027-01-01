"use client";

import { useSession } from "next-auth/react";

import { WithdrawDialog } from "@/components/account/WithdrawDialog";

/** 내 계정 정보와 회원 탈퇴 */
export function AccountSettings() {
  const { data: session } = useSession();
  const user = session?.user;

  if (!user) return null;

  return (
    <div className="mt-6 flex flex-col gap-8">
      <dl className="grid grid-cols-[5rem_1fr] gap-y-3 rounded-xl border p-4 text-sm">
        <dt className="text-muted-foreground">닉네임</dt>
        <dd className="break-words">{user.name}</dd>
        <dt className="text-muted-foreground">이메일</dt>
        <dd className="break-all">{user.email}</dd>
      </dl>

      <section aria-labelledby="withdraw-heading" className="rounded-xl border p-4">
        <h2 id="withdraw-heading" className="font-semibold">
          회원 탈퇴
        </h2>
        {user.role === "ADMIN" ? (
          <p className="text-muted-foreground mt-2 text-sm">관리자 계정은 탈퇴할 수 없습니다.</p>
        ) : (
          <>
            <ul className="text-muted-foreground mt-2 list-disc space-y-1 pl-5 text-sm">
              <li>이메일, 닉네임, 비밀번호가 바로 삭제되며 되돌릴 수 없습니다.</li>
              <li>공개한 글과 댓글은 &ldquo;탈퇴한 회원&rdquo; 이름으로 남습니다.</li>
              <li>탈퇴 후에는 직접 지울 수 없으니, 지우고 싶은 글과 댓글은 먼저 삭제해주세요.</li>
              <li>비공개 글은 함께 삭제됩니다.</li>
            </ul>
            <div className="mt-4">
              <WithdrawDialog userId={user.id} />
            </div>
          </>
        )}
      </section>
    </div>
  );
}
