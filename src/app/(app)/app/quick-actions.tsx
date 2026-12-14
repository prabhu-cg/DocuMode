"use client";

import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import {
  BookIcon,
  BoltIcon,
  ChevronDownIcon,
  PlusIcon,
  SendIcon,
  UploadIcon,
  UsersIcon,
} from "@/components/icons";

interface Action {
  href: string;
  title: string;
  description: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

/**
 * The few things someone most often does next. What is offered depends on their role and on the
 * design system they are looking at (or, elsewhere, the one they touched last).
 */
export function QuickActions({
  systems,
  canEdit,
  isAdmin,
}: {
  systems: { id: string; name: string }[];
  /** Decided on the server, from the person's role: this component only shows what it is told. */
  canEdit: boolean;
  isAdmin: boolean;
}) {
  const pathname = usePathname();
  const inSystem = pathname.match(/^\/app\/design-systems\/([0-9a-f-]{36})/)?.[1];
  const target = systems.find((s) => s.id === inSystem) ?? systems[0];
  const base = target ? `/app/design-systems/${target.id}` : "";

  const actions: (Action | false | null)[] = [
    canEdit && {
      href: "/app/design-systems/new",
      title: "New design system",
      description: "Start with a name and a short description.",
      icon: PlusIcon,
    },
    canEdit && target
      ? {
          href: `${base}/import`,
          title: "Import from Figma",
          description: `Upload a plugin export into ${target.name}.`,
          icon: UploadIcon,
        }
      : null,
    target
      ? {
          href: `${base}/documentation`,
          title: canEdit ? "Edit documentation" : "Read documentation",
          description: `Open ${target.name} in the editor.`,
          icon: BookIcon,
        }
      : null,
    target
      ? {
          href: `${base}/documentation/publish`,
          title: "Publish and export",
          description: "Put the site online, or download Markdown or JSON.",
          icon: SendIcon,
        }
      : null,
    {
      href: "/app/example",
      title: "Explore the example",
      description: "Look around a finished design system. It is read-only.",
      icon: BookIcon,
    },
    isAdmin && {
      href: "/app/members",
      title: "Invite a teammate",
      description: "Create a single-use invitation link.",
      icon: UsersIcon,
    },
  ];
  const items = actions.filter((a): a is Action => Boolean(a));
  if (items.length === 0) return null;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="focus-ring group inline-flex h-control-sm items-center gap-2 rounded-pill border border-border-strong bg-background px-4 font-semibold whitespace-nowrap text-foreground hover:bg-muted data-[state=open]:bg-muted">
        <BoltIcon />
        Quick actions
        <ChevronDownIcon className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-80 max-w-[calc(100vw-2rem)] rounded-menu border bg-popover p-1.5 text-popover-foreground shadow-raised"
        >
          <DropdownMenu.Label className="px-3 py-1.5 text-label font-normal text-muted-foreground">
            Quick actions
          </DropdownMenu.Label>
          {items.map(({ href, title, description, icon: Icon }) => (
            <DropdownMenu.Item key={href} asChild>
              {/* No ring or border here: the filled row is the only hover and keyboard highlight. */}
              <Link
                href={href}
                className="flex cursor-pointer items-start gap-3 rounded-menu px-3 py-2.5 outline-none data-highlighted:bg-muted"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-menu bg-primary-soft text-primary-text">
                  <Icon />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-foreground">{title}</span>
                  <span className="block text-muted-foreground">{description}</span>
                </span>
              </Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
