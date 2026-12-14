import type { MetadataRoute } from "next";
import { isIndexable, siteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  if (!isIndexable()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/auth/", "/invite/", "/w/", "/app", "/workspaces", "/foundation"],
    },
    sitemap: new URL("/sitemap.xml", siteUrl()).toString(),
  };
}
