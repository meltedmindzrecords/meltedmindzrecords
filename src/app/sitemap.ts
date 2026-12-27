import type { MetadataRoute } from "next";

import { getArtists, getReleases } from "@/lib/content";
import { PUBLIC_SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [artists, releases] = await Promise.all([getArtists(), getReleases()]);
  const staticRoutes = [
    "",
    "/artists",
    "/releases",
    "/news",
    "/about",
    "/contact",
    "/careers",
    "/internships",
    "/privacy-policy",
    "/terms-of-use",
    "/cookie-policy",
    "/dmca",
    "/accessibility",
    "/do-not-sell",
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: `${PUBLIC_SITE_URL}${route}`,
      changeFrequency: route === "" ? ("weekly" as const) : ("monthly" as const),
      priority: route === "" ? 1 : 0.7,
    })),
    // getArtists() is the public roster only: hidden artists are excluded
    // in the data layer, so they cannot leak into the sitemap.
    ...artists.map((artist) => ({
      url: `${PUBLIC_SITE_URL}/artists/${artist.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...releases.map((release) => ({
      url: `${PUBLIC_SITE_URL}/releases/${release.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
