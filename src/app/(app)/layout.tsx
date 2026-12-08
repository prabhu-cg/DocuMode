import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/modules/auth";
import { signOut } from "./actions";

/** Chrome only. Each page checks access itself: layouts do not re-run on every navigation. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <div className="min-h-screen">
      <header className="border-b bg-surface">
        <div className="flex h-16 items-center justify-between gap-3 px-gutter lg:px-gutter-lg">
          <Link href="/workspaces" className="focus-ring rounded-pill">
            <Wordmark />
          </Link>
          {user && (
            <form action={signOut} className="flex min-w-0 items-center gap-3">
              <span className="hidden truncate text-muted-foreground sm:block">{user.email}</span>
              <Button type="submit" variant="outline" size="sm">
                Sign out
              </Button>
            </form>
          )}
        </div>
      </header>
      {children}
    </div>
  );
}
