"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { PenSquare, User as UserIcon, LogOut, LayoutDashboard, Search, Settings } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export function Header() {
  const { data: session, status } = useSession();
  const isLoading = status === "loading";
  const user = session?.user;

  return (
    <header className="bg-background/80 sticky top-0 z-40 w-full border-b backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="shrink-0 font-semibold tracking-tight">
          lsh_blog
        </Link>

        <nav className="flex min-w-0 items-center gap-1 sm:gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="검색"
            nativeButton={false}
            render={
              <Link href="/search">
                <Search className="h-4 w-4" />
              </Link>
            }
          />
          <ThemeToggle />

          {isLoading ? null : user ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                nativeButton={false}
                aria-label="글쓰기"
                render={
                  <Link href="/posts/new">
                    <PenSquare className="h-4 w-4 sm:mr-1" aria-hidden />
                    {/* 좁은 화면에서는 아이콘만 (이름은 aria-label이 제공) */}
                    <span className="hidden sm:inline">글쓰기</span>
                  </Link>
                }
              />

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="outline" size="sm" className="max-w-28 sm:max-w-48">
                      <span className="truncate">{user.name}</span>
                    </Button>
                  }
                />
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    render={
                      <Link href="/my/posts">
                        <UserIcon className="mr-2 h-4 w-4" />
                        마이페이지
                      </Link>
                    }
                  />
                  <DropdownMenuItem
                    render={
                      <Link href="/my/account">
                        <Settings className="mr-2 h-4 w-4" />
                        계정 설정
                      </Link>
                    }
                  />
                  {user.role === "ADMIN" && (
                    <DropdownMenuItem
                      render={
                        <Link href="/admin">
                          <LayoutDashboard className="mr-2 h-4 w-4" />
                          관리자
                        </Link>
                      }
                    />
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/" })}>
                    <LogOut className="mr-2 h-4 w-4" />
                    로그아웃
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                nativeButton={false}
                render={<Link href="/login">로그인</Link>}
              />
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href="/signup">회원가입</Link>}
              />
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
