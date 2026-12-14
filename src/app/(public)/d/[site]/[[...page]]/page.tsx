import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsSite } from "@/components/docs/site";
import { loadPublicSite } from "../load";

/**
 * A published documentation site. It renders only the frozen snapshot stored with the
 * publication: no workspace, member or draft data is reachable from here.
 */
const load = loadPublicSite;

export async function generateMetadata({
  params,
}: PageProps<"/d/[site]/[[...page]]">): Promise<Metadata> {
  const { site, page } = await params;
  const found = await load(site);
  if (!found) return { title: "Not found", robots: { index: false } };
  const current = found.snapshot.pages.find((p) => p.slug === page?.[0]) ?? found.snapshot.pages[0];
  return {
    title:
      current && current.slug !== found.snapshot.pages[0]?.slug
        ? `${current.title} · ${found.snapshot.designSystem.name}`
        : found.snapshot.designSystem.name,
    description:
      found.snapshot.designSystem.description ??
      `Design system documentation for ${found.snapshot.designSystem.name}.`,
  };
}

export default async function PublishedSitePage({ params }: PageProps<"/d/[site]/[[...page]]">) {
  const { site, page } = await params;
  const found = await load(site);
  if (!found) notFound();
  // Pages are flat: one segment. Anything else is not a page.
  if (page && (page.length > 1 || !found.snapshot.pages.some((p) => p.slug === page[0])))
    notFound();

  return (
    <DocsSite
      snapshot={found.snapshot}
      template={found.snapshot.template}
      currentSlug={page?.[0] ?? null}
      hrefFor={(slug) => `/d/${found.slug}${slug ? `/${slug}` : ""}`}
      assetUrl={(assetId) => `/d/${found.slug}/assets/${assetId}`}
    />
  );
}
