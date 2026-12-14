"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { BookIcon, LayersIcon, HomeIcon, PlusIcon, UserIcon, UsersIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { SITE } from "@/content/site";
import { cn } from "@/lib/utils";
import type { WorkspaceRole } from "@/modules/workspaces"; // type only: erased, so no server code ships
import { WorkspaceSwitcher } from "./workspace-switcher";

interface WorkspaceLink {
  name: string;
  slug: string;
}

interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  exact?: boolean;
}

const GROUPS: NavItem[][] = [
  [{ href: "/app", label: "Dashboard", icon: HomeIcon, exact: true }],
  [
    { href: "/app/design-systems", label: "Design systems", icon: LayersIcon },
    { href: "/app/members", label: "Members", icon: UsersIcon },
  ],
  [
    { href: "/app/example", label: "Example", icon: BookIcon },
    { href: "/app/profile", label: "Profile", icon: UserIcon },
  ],
];

export function Sidebar({
  current,
  workspaces,
  role,
  email,
}: {
  current: WorkspaceLink;
  workspaces: WorkspaceLink[];
  role: WorkspaceRole;
  email: string;
}) {
  const pathname = usePathname();
  return (
    <aside className="shrink-0 self-start border-b bg-surface max-lg:w-full lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-sidebar lg:flex-col lg:overflow-y-auto lg:border-r lg:border-b-0">
      <div className="px-5 pt-5 pb-4">
        <Link href="/app" className="focus-ring inline-block rounded-pill">
          <Wordmark className="text-lead" />
        </Link>
        <p className="mt-1 text-label font-normal text-muted-foreground">{SITE.tagline}</p>
      </div>

      <div className="flex flex-col gap-3 px-4">
        <WorkspaceSwitcher current={current} workspaces={workspaces} />
        {role !== "viewer" && (
          <Button asChild variant="outline" className="w-full">
            <Link href="/app/design-systems/new">
              <PlusIcon />
              New design system
            </Link>
          </Button>
        )}
      </div>

      <nav aria-label="Workspace" className="mt-4 px-4 pb-4">
        {GROUPS.map((group, index) => (
          <ul key={index} className={cn("flex flex-col gap-0.5 py-2", index > 0 && "border-t")}>
            {group.map(({ href, label, icon: Icon, exact }) => {
              const active = exact ? pathname === href : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "focus-ring flex items-center gap-3 rounded-pill px-3.5 py-2 text-body font-medium",
                      active
                        ? "bg-accent font-semibold text-accent-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <Icon />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        ))}
      </nav>

      <p className="mt-auto px-5 py-4 text-label font-normal break-words text-muted-foreground max-lg:hidden">
        Signed in as {email}
        <span className="block">
          <span className="capitalize">{role}</span> in this workspace
        </span>
      </p>
    </aside>
  );
}
