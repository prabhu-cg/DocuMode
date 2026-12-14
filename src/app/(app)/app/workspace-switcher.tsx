"use client";

import Link from "next/link";
import { Dialog, DropdownMenu } from "radix-ui";
import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createWorkspaceAction } from "../workspaces/actions";

interface WorkspaceLink {
  name: string;
  slug: string;
}

// The filled row is the only hover and keyboard highlight. A focus ring on top of it (Radix focuses
// the row under the pointer) would draw a second border around the same thing.
const item =
  "flex cursor-pointer items-center gap-2 rounded-menu px-3 py-2 break-words text-foreground outline-none data-highlighted:bg-muted";

/**
 * The workspace menu: a dropdown over the page (not a block that pushes it down), the current
 * workspace marked, and a way to add another without leaving the page.
 */
export function WorkspaceSwitcher({
  current,
  workspaces,
}: {
  current: WorkspaceLink;
  workspaces: WorkspaceLink[];
}) {
  const [creating, setCreating] = useState(false);

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className="focus-ring group flex w-full items-center justify-between gap-3 rounded-menu border bg-background px-3 py-2 text-left">
          <span className="min-w-0">
            <span className="block text-label font-normal text-muted-foreground">Workspace</span>
            <span className="block font-semibold break-words text-foreground">{current.name}</span>
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m4 6 4 4 4-4" />
          </svg>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="start"
            sideOffset={6}
            className="z-50 w-(--radix-dropdown-menu-trigger-width) min-w-60 rounded-menu border bg-popover p-1.5 text-popover-foreground shadow-raised"
          >
            <DropdownMenu.Label className="px-3 py-1.5 text-label font-normal text-muted-foreground">
              Your workspaces
            </DropdownMenu.Label>
            {workspaces.map((workspace) => {
              const isCurrent = workspace.slug === current.slug;
              return (
                <DropdownMenu.Item key={workspace.slug} asChild>
                  {/* A plain link: switching sets a cookie in a route handler, so it needs a full navigation. */}
                  <a
                    href={`/app/switch/${workspace.slug}`}
                    aria-current={isCurrent ? "true" : undefined}
                    className={item}
                  >
                    <span className="min-w-0 flex-1">{workspace.name}</span>
                    {isCurrent && (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        className="size-4 shrink-0 text-primary-text"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m3.5 8.5 3 3 6-7" />
                      </svg>
                    )}
                    {isCurrent && <span className="sr-only">(current)</span>}
                  </a>
                </DropdownMenu.Item>
              );
            })}
            <DropdownMenu.Separator className="-mx-1.5 my-1.5 h-px bg-border" />
            <DropdownMenu.Item className={item} onSelect={() => setCreating(true)}>
              <PlusIcon className="size-4 shrink-0 text-primary-text" />
              New workspace
            </DropdownMenu.Item>
            <DropdownMenu.Item asChild>
              <Link href="/workspaces" className={item}>
                Manage workspaces
              </Link>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <Dialog.Root open={creating} onOpenChange={setCreating}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-card border bg-popover text-popover-foreground shadow-raised"
          >
            <div className="flex items-center justify-between gap-4 border-b bg-surface px-6 py-4">
              <Dialog.Title className="font-display text-lead text-foreground">
                New workspace
              </Dialog.Title>
              <Dialog.Close asChild>
                <Button variant="outline" size="sm">
                  Close
                </Button>
              </Dialog.Close>
            </div>
            <div className="p-6">
              <ActionForm action={createWorkspaceAction} className="flex flex-col gap-3">
                <Label htmlFor="new-workspace-name">Name</Label>
                <Input id="new-workspace-name" name="name" required maxLength={120} autoFocus />
                <p className="text-muted-foreground">
                  A workspace holds its own design systems and members. You will be taken to it.
                </p>
                <div>
                  <SubmitButton>Create workspace</SubmitButton>
                </div>
              </ActionForm>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
