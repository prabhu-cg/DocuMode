"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface WorkspaceLink {
  name: string;
  slug: string;
}

const item = "focus-ring block rounded-pill px-3 py-2 break-words";
const state = (current: boolean) =>
  current ? "bg-accent font-semibold text-accent-foreground" : "text-foreground hover:bg-muted";

export function WorkspaceNav({
  current,
  workspaces,
}: {
  current: WorkspaceLink;
  workspaces: WorkspaceLink[];
}) {
  const pathname = usePathname();
  const base = `/w/${current.slug}`;
  const onMembers = pathname.startsWith(`${base}/members`);

  return (
    <nav
      aria-label="Workspace"
      className="shrink-0 border-b bg-surface p-3 lg:min-h-[calc(100vh-4rem)] lg:w-sidebar lg:border-r lg:border-b-0"
    >
      {/* Native disclosure: switching needs no script and is keyboard accessible. */}
      <details key={pathname} className="mb-3 rounded-menu border bg-background">
        <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-3 rounded-menu px-3 py-2 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 font-semibold break-words text-foreground">{current.name}</span>
          <span className="shrink-0 text-label text-primary-text">Switch</span>
        </summary>
        <ul className="border-t p-1">
          {workspaces.map((workspace) => (
            <li key={workspace.slug}>
              <Link
                href={`/w/${workspace.slug}`}
                aria-current={workspace.slug === current.slug ? "true" : undefined}
                className={cn(item, state(workspace.slug === current.slug))}
              >
                {workspace.name}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/workspaces" className={cn(item, "text-primary-text hover:bg-muted")}>
              All workspaces and new
            </Link>
          </li>
        </ul>
      </details>
      <ul className="flex gap-1 lg:flex-col">
        <li>
          <Link
            href={base}
            aria-current={onMembers ? undefined : "page"}
            className={cn(item, state(!onMembers))}
          >
            Design systems
          </Link>
        </li>
        <li>
          <Link
            href={`${base}/members`}
            aria-current={onMembers ? "page" : undefined}
            className={cn(item, state(onMembers))}
          >
            Members
          </Link>
        </li>
      </ul>
    </nav>
  );
}
