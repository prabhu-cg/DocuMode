import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { FOOTER_LINKS, SITE } from "@/content/site";
import { cn } from "@/lib/utils";
import { CONTAINER } from "./section";

export function SiteFooter({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <footer className="border-t bg-surface">
      <div className={cn(CONTAINER, "flex flex-col gap-8 py-12 md:flex-row md:justify-between")}>
        <div>
          <Wordmark className="text-lead" />
          <p className="mt-2 max-w-xs text-muted-foreground">{SITE.tagline}</p>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-10 gap-y-1 sm:grid-cols-3">
            {FOOTER_LINKS.map((link) =>
              signedIn && link.href === "/sign-in"
                ? { href: "/app", label: "Open workspace" }
                : link,
            ).map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="focus-ring inline-block rounded-sm py-2 text-foreground underline-offset-4 hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
