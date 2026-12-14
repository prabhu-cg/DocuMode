import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ImportBadge, PublicationBadge, Stat } from "@/components/status";
import { formatDate, plural } from "@/lib/format";
import { getEntitlements } from "@/modules/billing";
import { loadDashboard } from "@/modules/design-systems";
import { loadApp } from "./context";
import { Onboarding } from "./onboarding";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { supabase, user, workspace } = await loadApp("/app");
  if (!workspace) {
    return (
      <div className="px-gutter py-12">
        <Onboarding email={user.email ?? "your account"} />
      </div>
    );
  }

  const [{ systems, activity }, entitlements] = await Promise.all([
    loadDashboard(supabase, workspace.id),
    getEntitlements(supabase, workspace.id),
  ]);
  const canEdit = workspace.role !== "viewer";
  const atLimit =
    entitlements.maxDesignSystems !== null && systems.length >= entitlements.maxDesignSystems;
  const totals = {
    components: systems.reduce((n, s) => n + s.components, 0),
    tokens: systems.reduce((n, s) => n + s.tokens, 0),
    published: systems.filter((s) => s.publication.state === "published").length,
  };

  return (
    <div>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-headline">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">{workspace.name}</p>
        </div>
        {canEdit &&
          (atLimit ? (
            <p className="max-w-xs text-label font-normal text-muted-foreground">
              Your {entitlements.plan} plan includes{" "}
              {plural(entitlements.maxDesignSystems!, "design system")}.
            </p>
          ) : (
            <Button asChild>
              <Link href="/app/design-systems/new">New design system</Link>
            </Button>
          ))}
      </header>

      <section aria-label="Totals" className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Design systems"
          value={systems.length}
          hint={
            entitlements.maxDesignSystems === null
              ? undefined
              : `Plan allows ${entitlements.maxDesignSystems}`
          }
        />
        <Stat
          label="Components"
          value={totals.components}
          hint={
            entitlements.maxComponents === null
              ? undefined
              : `Plan allows ${entitlements.maxComponents} per system`
          }
        />
        <Stat label="Design tokens" value={totals.tokens} />
        <Stat label="Published sites" value={totals.published} />
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="systems">
          <h2 id="systems" className="mb-3 font-sans text-title">
            Design systems
          </h2>
          {systems.length === 0 ? (
            <Card className="items-start">
              <h3 className="font-sans text-title">Create your first design system</h3>
              <p className="text-muted-foreground">
                A design system holds the components, tokens and documentation for one product or
                brand. Next you will import it from Figma.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                {canEdit ? (
                  <Button asChild>
                    <Link href="/app/design-systems/new">Create a design system</Link>
                  </Button>
                ) : (
                  <p className="text-muted-foreground">Ask an editor or admin to create one.</p>
                )}
                <Button asChild variant="outline">
                  <Link href="/app/example">Explore the example</Link>
                </Button>
              </div>
            </Card>
          ) : (
            <ul className="flex flex-col gap-3">
              {systems.map((system) => (
                <li key={system.id} className="rounded-card border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h3 className="font-sans text-title break-words">
                      <Link
                        href={`/app/design-systems/${system.id}`}
                        className="focus-ring rounded-sm underline-offset-4 hover:underline"
                      >
                        {system.name}
                      </Link>
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <ImportBadge status={system.lastImport?.status ?? null} />
                      <PublicationBadge state={system.publication.state} />
                    </div>
                  </div>
                  <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-muted-foreground tabular-nums">
                    <div>
                      <dt className="inline">Components </dt>
                      <dd className="inline font-semibold text-foreground">{system.components}</dd>
                    </div>
                    <div>
                      <dt className="inline">Tokens </dt>
                      <dd className="inline font-semibold text-foreground">{system.tokens}</dd>
                    </div>
                    <div>
                      <dt className="inline">Doc pages </dt>
                      <dd className="inline font-semibold text-foreground">{system.pages}</dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-label font-normal text-muted-foreground">
                    {system.lastImport
                      ? `Last import: “${system.lastImport.sourceName}”, ${formatDate(system.lastImport.at)}`
                      : "Nothing has been imported yet."}
                    {system.publication.state === "published" && system.publication.slug && (
                      <>
                        {" · "}
                        <Link
                          href={`/d/${system.publication.slug}`}
                          className="text-primary-text underline underline-offset-4"
                        >
                          View site
                        </Link>
                      </>
                    )}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {canEdit && (
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/app/design-systems/${system.id}/import`}>Import</Link>
                      </Button>
                    )}
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/app/design-systems/${system.id}/documentation`}>
                        Documentation
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/app/design-systems/${system.id}/components`}>Components</Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="activity">
          <h2 id="activity" className="mb-3 font-sans text-title">
            Recent activity
          </h2>
          {activity.length === 0 ? (
            <p className="rounded-card border border-dashed border-border-strong p-5 text-muted-foreground">
              Nothing has happened yet. Imports, edits and publications appear here.
            </p>
          ) : (
            <ul className="flex flex-col rounded-card border bg-card">
              {activity.map((item, index) => (
                <li key={`${item.at}-${index}`} className="border-t p-4 first:border-t-0">
                  <Link
                    href={item.href}
                    className="focus-ring rounded-sm break-words hover:underline"
                  >
                    {item.text}
                  </Link>
                  <p className="mt-1 flex items-center gap-2 text-label font-normal text-muted-foreground">
                    {formatDate(item.at)}
                    {item.tone === "warning" && <Badge variant="warning">Needs attention</Badge>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
