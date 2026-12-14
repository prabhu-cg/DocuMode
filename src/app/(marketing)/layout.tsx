import type { ReactNode } from "react";
import { SiteFooter } from "@/components/marketing/footer";
import { SiteHeader } from "@/components/marketing/header";
import { getCurrentUser } from "@/modules/auth";

export default async function MarketingLayout({ children }: { children: ReactNode }) {
  // Someone who is already signed in is offered their workspace, not a sign-in they do not need.
  const signedIn = (await getCurrentUser()) !== null;
  return (
    <>
      <a
        href="#content"
        className="focus-ring sr-only rounded-pill bg-background px-4 py-2 text-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to content
      </a>
      <SiteHeader signedIn={signedIn} />
      <main id="content" className="text-copy">
        {children}
      </main>
      <SiteFooter signedIn={signedIn} />
    </>
  );
}
