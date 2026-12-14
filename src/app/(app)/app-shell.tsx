import Link from "next/link";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { UserMenu } from "@/components/user-menu";
import { parseTheme, THEME_COOKIE } from "@/lib/theme";
import { getCurrentUser } from "@/modules/auth";
import { listDesignSystems } from "@/modules/design-systems";
import { hasAtLeast } from "@/modules/workspaces";
import { signOut } from "./actions";
import { loadApp } from "./app/context";
import { Sidebar } from "./app/sidebar";
import { Topbar } from "./app/topbar";

/**
 * The signed-in frame: a sidebar with the workspace, the main places and the next steps, and a slim
 * bar with quick actions, the theme and the account. Chrome only: each page checks access itself,
 * because layouts do not re-run on every navigation.
 */
export async function AppShell({ children, returnTo }: { children: ReactNode; returnTo: string }) {
  const user = await getCurrentUser();
  if (!user) return <>{children}</>;
  const { supabase, workspace, workspaces } = await loadApp(returnTo);
  const email = user.email ?? "?";

  // No workspace yet: onboarding is a focused page, with just the way out.
  if (!workspace) {
    return (
      <div className="min-h-screen">
        <header className="flex h-14 items-center justify-between border-b bg-surface px-gutter lg:px-gutter-lg">
          <Link href="/app" className="focus-ring rounded-pill">
            <Wordmark />
          </Link>
          <UserMenu email={email} signOut={signOut} />
        </header>
        <main id="main" className="mx-auto w-full max-w-app px-gutter py-8 lg:px-gutter-lg">
          {children}
        </main>
      </div>
    );
  }

  const [systems, theme] = await Promise.all([
    listDesignSystems(supabase, workspace.id),
    cookies().then((jar) => parseTheme(jar.get(THEME_COOKIE)?.value)),
  ]);

  return (
    <div className="lg:flex lg:min-h-screen">
      <Sidebar current={workspace} workspaces={workspaces} role={workspace.role} email={email} />
      <div className="min-w-0 flex-1">
        <Topbar
          systems={systems.map((s) => ({ id: s.id, name: s.name }))}
          canEdit={hasAtLeast(workspace.role, "editor")}
          isAdmin={hasAtLeast(workspace.role, "admin")}
          theme={theme}
          email={email}
          signOut={signOut}
        />
        <main id="main" className="mx-auto w-full max-w-app min-w-0 px-gutter py-8 lg:px-gutter-lg">
          {children}
        </main>
      </div>
    </div>
  );
}
