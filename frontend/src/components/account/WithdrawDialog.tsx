"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { withdrawAccount } from "@/lib/actions/withdrawAccount";
import { useDraftStore } from "@/store/draftStore";

/** 비밀번호를 다시 확인한 뒤 탈퇴한다. */
export function WithdrawDialog({ userId }: { userId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearUserDrafts = useDraftStore((state) => state.clearUserDrafts);

  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleOpenChange(next: boolean) {
    if (isPending) return; // 처리 중에는 닫지 않는다 — 결과를 모른 채 화면을 떠나게 된다
    setOpen(next);
    setPassword("");
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await withdrawAccount(password).catch(() => ({
        ok: false as const,
        message: "서버에 연결하지 못했습니다. 잠시 후 다시 시도해주세요.",
      }));
      if (!result.ok) {
        setError(result.message);
        return;
      }

      clearUserDrafts(userId);
      await signOut({ redirect: false });
      queryClient.clear(); // 화면에 캐시된 "내 글" 목록 제거
      toast.success("탈퇴가 완료되었습니다. 그동안 이용해주셔서 감사합니다.");
      router.replace("/");
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <Button type="button" variant="destructive" size="sm" onClick={() => setOpen(true)}>
        회원 탈퇴
      </Button>
      <DialogContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>정말 탈퇴하시겠습니까?</DialogTitle>
            <DialogDescription>
              계정 정보는 바로 삭제되며 되돌릴 수 없습니다. 계속하려면 비밀번호를 입력해주세요.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="withdraw-password" className="text-sm font-medium">
              비밀번호
            </label>
            <Input
              id="withdraw-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => handleOpenChange(false)}
            >
              취소
            </Button>
            <Button type="submit" variant="destructive" disabled={isPending || !password}>
              {isPending ? "처리 중..." : "탈퇴하기"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
