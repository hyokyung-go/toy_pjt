import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { SiteHeaderNav } from "@/components/site-header-nav";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export async function SiteHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 sm:px-6">
        <Link href="/" className="font-heading font-semibold">
          E-Jik
        </Link>
        {signedIn && (
          <div className="order-last w-full sm:order-none sm:w-auto sm:flex-1">
            <SiteHeaderNav />
          </div>
        )}
        <nav aria-label="계정" className="ml-auto flex items-center gap-2">
          {signedIn ? (
            <>
              <Link href="/settings" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                설정
              </Link>
              <LogoutButton />
            </>
          ) : (
            <Link href="/auth/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
              로그인
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
