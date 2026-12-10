"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

// Top menu. Only the resume editor exists so far; the other two are shown in
// place so the menu keeps its final shape, but they are not links yet.
export function SiteHeaderNav() {
  const pathname = usePathname();
  const resumeActive = pathname === "/my-resume";
  const base = "rounded-lg px-2.5 py-1 text-sm whitespace-nowrap";

  return (
    <nav aria-label="주 메뉴" className="flex items-center gap-1">
      <Link
        href="/my-resume"
        aria-current={resumeActive ? "page" : undefined}
        className={cn(base, resumeActive ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}
      >
        이력서
      </Link>
      <span aria-disabled="true" className={cn(base, "cursor-not-allowed text-muted-foreground/60")}>
        공고 Check
      </span>
      <span aria-disabled="true" className={cn(base, "cursor-not-allowed text-muted-foreground/60")}>
        모의면접
      </span>
    </nav>
  );
}
