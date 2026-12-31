import type { MetadataRoute } from "next";

import { PUBLIC_SITE_URL } from "@/lib/site";

export const revalidate = 3600;

/**
 * Verbatim Rebellion structure: the public site is exactly four pages.
 * Legal compliance pages are footer-only and deliberately not listed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/artists", "/about", "/contact"].map((route) => ({
    url: `${PUBLIC_SITE_URL}${route}`,
    changeFrequency: route === "" ? ("weekly" as const) : ("monthly" as const),
    priority: route === "" ? 1 : 0.8,
  }));
}
