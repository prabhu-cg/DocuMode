import { dbError, type Db } from "@/lib/db";

export interface SystemOverview {
  id: string;
  name: string;
  description: string | null;
  template: string;
  updatedAt: string;
  components: number;
  tokens: number;
  pages: number;
  /** The latest import that was confirmed or is waiting; discarded reviews are not counted. */
  lastImport: { status: string; at: string; sourceName: string } | null;
  publication: {
    state: "published" | "unpublished" | "never";
    slug: string | null;
    at: string | null;
  };
}

export interface ActivityItem {
  at: string;
  text: string;
  href: string;
  tone: "neutral" | "success" | "warning";
}

const count = async (
  query: PromiseLike<{ count: number | null; error: { code?: string; message: string } | null }>,
) => {
  const { count: n, error } = await query;
  if (error) throw dbError(error);
  return n ?? 0;
};

/** Everything the dashboard shows is read from real rows. Nothing is estimated or sampled. */
export async function loadDashboard(db: Db, workspaceId: string) {
  const systems = await db
    .from("design_systems")
    .select("id, name, description, template, updated_at")
    .eq("workspace_id", workspaceId)
    .order("name")
    .limit(100);
  if (systems.error) throw dbError(systems.error);

  const overviews = await Promise.all(
    systems.data.map(async (system): Promise<SystemOverview> => {
      const head = { count: "exact", head: true } as const;
      const [components, tokens, pages, job, publication] = await Promise.all([
        count(
          db
            .from("components")
            .select("id", head)
            .eq("design_system_id", system.id)
            .is("removed_at", null),
        ),
        count(
          db
            .from("tokens")
            .select("id", head)
            .eq("design_system_id", system.id)
            .is("removed_at", null),
        ),
        count(db.from("doc_pages").select("id", head).eq("design_system_id", system.id)),
        db
          .from("import_jobs")
          .select("status, created_at, finished_at, sources!inner(display_name, design_system_id)")
          .eq("sources.design_system_id", system.id)
          // Walking away from a review changes nothing, so it is not the system's import status.
          .neq("status", "cancelled")
          .order("created_at", { ascending: false })
          .limit(1),
        db
          .from("publications")
          .select("status, slug, published_at, version")
          .eq("design_system_id", system.id)
          .order("version", { ascending: false })
          .limit(1),
      ]);
      if (job.error) throw dbError(job.error);
      if (publication.error) throw dbError(publication.error);
      const latestJob = job.data[0];
      const latestPublication = publication.data[0];
      return {
        id: system.id,
        name: system.name,
        description: system.description,
        template: system.template,
        updatedAt: system.updated_at,
        components,
        tokens,
        pages,
        lastImport: latestJob
          ? {
              status: latestJob.status,
              at: latestJob.finished_at ?? latestJob.created_at,
              sourceName: latestJob.sources.display_name,
            }
          : null,
        publication: latestPublication
          ? {
              state: latestPublication.status === "published" ? "published" : "unpublished",
              slug: latestPublication.slug,
              at: latestPublication.published_at,
            }
          : { state: "never", slug: null, at: null },
      };
    }),
  );

  // Activity: imports, publications and documentation edits, newest first.
  const ids = systems.data.map((s) => s.id);
  const names = new Map(systems.data.map((s) => [s.id, s.name]));
  const activity: ActivityItem[] = [];
  if (ids.length > 0) {
    const [jobs, publications, edits] = await Promise.all([
      db
        .from("import_jobs")
        .select("status, created_at, finished_at, sources!inner(display_name, design_system_id)")
        .in("sources.design_system_id", ids)
        .order("created_at", { ascending: false })
        .limit(8),
      db
        .from("publications")
        .select("design_system_id, status, version, published_at, updated_at")
        .in("design_system_id", ids)
        .order("updated_at", { ascending: false })
        .limit(8),
      db
        .from("doc_pages")
        .select("design_system_id, title, updated_at, generated_at, origin")
        .in("design_system_id", ids)
        .order("updated_at", { ascending: false })
        .limit(40),
    ]);
    for (const result of [jobs, publications, edits]) if (result.error) throw dbError(result.error);

    for (const job of jobs.data ?? []) {
      const dsId = job.sources.design_system_id;
      const name = names.get(dsId) ?? "A design system";
      const text = {
        queued: `Import from “${job.sources.display_name}” is waiting for review in ${name}`,
        running: `Import from “${job.sources.display_name}” is being applied to ${name}`,
        succeeded: `Imported “${job.sources.display_name}” into ${name}`,
        failed: `Import from “${job.sources.display_name}” into ${name} failed`,
        cancelled: `Discarded an import from “${job.sources.display_name}” in ${name}`,
      }[job.status];
      activity.push({
        at: job.finished_at ?? job.created_at,
        text,
        href: `/app/design-systems/${dsId}/import`,
        tone:
          job.status === "succeeded" ? "success" : job.status === "failed" ? "warning" : "neutral",
      });
    }
    for (const p of publications.data ?? []) {
      activity.push({
        at: p.updated_at,
        text: `${p.status === "published" ? "Published" : "Unpublished"} ${names.get(p.design_system_id) ?? "documentation"} (version ${p.version})`,
        href: `/app/design-systems/${p.design_system_id}/documentation/publish`,
        tone: p.status === "published" ? "success" : "neutral",
      });
    }
    // A page counts as edited by a person only if saved after it was generated (or it is theirs).
    for (const page of (edits.data ?? [])
      .filter((e) => e.origin === "manual" || !e.generated_at || e.updated_at > e.generated_at)
      .slice(0, 5)) {
      activity.push({
        at: page.updated_at,
        text: `Edited “${page.title}” in ${names.get(page.design_system_id) ?? "documentation"}`,
        href: `/app/design-systems/${page.design_system_id}/documentation`,
        tone: "neutral",
      });
    }
  }
  activity.sort((a, b) => (a.at < b.at ? 1 : -1));
  return { systems: overviews, activity: activity.slice(0, 8) };
}
