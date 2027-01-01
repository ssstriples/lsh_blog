import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

const LINKS = [
  { href: "/terms", label: "이용약관" },
  { href: "/privacy", label: "개인정보처리방침" },
];

export function Footer() {
  return (
    <footer className="text-muted-foreground border-t text-sm">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 px-4 py-4">
        <span>{SITE_NAME}</span>
        <nav aria-label="약관" className="flex gap-4">
          {LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="hover:text-foreground inline-flex min-h-11 items-center"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
