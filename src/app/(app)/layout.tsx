import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { UserMenu } from "@/components/user-menu";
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
          {user && <UserMenu email={user.email ?? "?"} signOut={signOut} />}
        </div>
      </header>
      {children}
    </div>
  );
}
