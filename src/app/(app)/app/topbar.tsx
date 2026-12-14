"use client";

import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/user-menu";
import type { Theme } from "@/lib/theme";
import { QuickActions } from "./quick-actions";

/** First match wins, so the specific routes come before the general ones. */
const TITLES: [RegExp, string][] = [
  [/^\/app$/, "Dashboard"],
  [/^\/app\/design-systems\/new/, "New design system"],
  [/^\/app\/design-systems\/[^/]+/, "Design system"],
  [/^\/app\/design-systems/, "Design systems"],
  [/^\/app\/example/, "Example design system"],
  [/^\/app\/members/, "Members"],
  [/^\/app\/profile/, "Profile"],
  [/^\/workspaces/, "Workspaces"],
];

export function Topbar({
  systems,
  canEdit,
  isAdmin,
  theme,
  email,
  signOut,
}: {
  systems: { id: string; name: string }[];
  canEdit: boolean;
  isAdmin: boolean;
  theme: Theme;
  email: string;
  signOut: () => Promise<void>;
}) {
  const pathname = usePathname();
  const title = TITLES.find(([pattern]) => pattern.test(pathname))?.[1] ?? "";
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b bg-background px-gutter lg:px-gutter-lg">
      <p className="min-w-0 truncate text-body text-muted-foreground">{title}</p>
      <div className="flex shrink-0 items-center gap-2">
        <QuickActions systems={systems} canEdit={canEdit} isAdmin={isAdmin} />
        <ThemeToggle initial={theme} />
        <UserMenu email={email} signOut={signOut} />
      </div>
    </header>
  );
}
