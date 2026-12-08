"use client";

import { DropdownMenu } from "radix-ui";

/** Initial in a circle; the menu names the account and signs out. */
export function UserMenu({ email, signOut }: { email: string; signOut: () => Promise<void> }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label="Account menu"
        className="focus-ring flex size-9 items-center justify-center rounded-pill border border-border-strong bg-primary-soft text-title text-primary-text uppercase"
      >
        {email.charAt(0)}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-56 rounded-menu border bg-popover p-1.5 text-popover-foreground shadow-raised"
        >
          <DropdownMenu.Label className="max-w-64 border-b px-3 py-2 break-words text-foreground">
            <span className="block text-muted-foreground">Signed in as</span>
            {email}
          </DropdownMenu.Label>
          <DropdownMenu.Item
            className="mt-1 cursor-pointer rounded-pill px-3 py-2 text-foreground outline-none data-highlighted:bg-muted"
            onSelect={() => void signOut()}
          >
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
