import type { Metadata } from "next";
import { SITE } from "@/content/site";

export function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

/** Preview deployments must never be indexed. */
export function isIndexable(): boolean {
  return !process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production";
}

export const PUBLIC_ROUTES = [
  "/",
  "/features",
  "/integrations",
  "/pricing",
  "/about",
  "/contact",
] as const;

export function pageMetadata(options: {
  path: string;
  title: string;
  description: string;
  index?: boolean;
}): Metadata {
  const { path, title, description, index = true } = options;
  const fullTitle = path === "/" ? title : `${title} · ${SITE.name}`;
  const image = { url: "/og.png", width: 1200, height: 630, alt: `${SITE.name}. ${SITE.tagline}` };
  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: path },
    robots: { index: index && isIndexable(), follow: isIndexable() },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      locale: "en_GB",
      url: path,
      title: fullTitle,
      description,
      images: [image],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image] },
  };
}
