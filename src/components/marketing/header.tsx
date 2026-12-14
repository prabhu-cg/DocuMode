"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { Button } from "@/components/ui/button";
import { NAVIGATION } from "@/content/site";
import { cn } from "@/lib/utils";
import { CONTAINER } from "./section";

const link = "focus-ring rounded-pill px-3 py-2 text-body";
const linkState = (current: boolean) =>
  current ? "bg-accent font-semibold text-accent-foreground" : "text-foreground hover:bg-muted";

export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const pathname = usePathname();
  // Remembering where the menu was opened closes it on navigation without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenOn(null);
      toggle.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const items = NAVIGATION.map((item) => (
    <li key={item.href}>
      <Link
        href={item.href}
        aria-current={pathname === item.href ? "page" : undefined}
        onClick={() => setOpenOn(null)}
        className={cn(link, "block", linkState(pathname === item.href))}
      >
        {item.label}
      </Link>
    </li>
  ));

  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
      <div className={cn(CONTAINER, "flex h-16 items-center justify-between gap-3")}>
        <Link href="/" className="focus-ring rounded-pill px-1">
          <Wordmark className="text-lead" />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">{items}</ul>
        </nav>
        <div className="flex items-center gap-2">
          {signedIn ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/app">Open workspace</Link>
            </Button>
          ) : (
            <>
              <Link href="/sign-in" className={cn(link, linkState(false), "hidden sm:block")}>
                Sign in
              </Link>
              <Button asChild variant="outline" size="sm">
                <Link href="/#waitlist">Get started</Link>
              </Button>
            </>
          )}
          <Button
            ref={toggle}
            variant="ghost"
            size="sm"
            className="lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpenOn(open ? null : pathname)}
          >
            {open ? "Close" : "Menu"}
          </Button>
        </div>
      </div>
      <nav
        id="mobile-menu"
        aria-label="Mobile"
        hidden={!open}
        className="border-t bg-background lg:hidden"
      >
        <ul className={cn(CONTAINER, "flex flex-col gap-1 py-3")}>
          {items}
          {!signedIn && (
            <li className="sm:hidden">
              <Link href="/sign-in" className={cn(link, linkState(false), "block")}>
                Sign in
              </Link>
            </li>
          )}
        </ul>
      </nav>
    </header>
  );
}
