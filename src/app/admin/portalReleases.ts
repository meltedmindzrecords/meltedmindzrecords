import type { SupabaseClient } from "@supabase/supabase-js";

import { isPublicPortalReleaseRow, releaseIdentityKey } from "@/lib/portalReleases";

import type { Row } from "./cms";

/**
 * Artist Tools releases as the website admin sees them.
 *
 * Read ONLY through public.portal_public_releases -- the same narrow
 * public view the main site merges into getReleases() (Approved /
 * Scheduled / Live, dated, visible artist). Never raw portal_releases:
 * a release still In review (or Submitted / Changes requested) must not
 * appear here either, and no private portal fields (notes, lyrics,
 * splits, money) are selected. Editing stays in Artist Tools; this is
 * a read-only window so every release on meltedmindzrecords.com is
 * visible from the site admin.
 */
export type PortalAdminRelease = {
  id: number;
  slug: string;
  title: string;
  artist: string;
  type: string;
  status: string;
  releaseDate: string;
  coverUrl: string | null;
};

export async function fetchPortalAdminReleases(
  supabase: SupabaseClient
): Promise<{ rows: PortalAdminRelease[]; error: string }> {
  const { data, error } = await supabase
    .from("portal_public_releases")
    .select("id, slug, title, artist, type, status, release_date, cover_url")
    .order("release_date", { ascending: false });
  if (error) return { rows: [], error: error.message };
  const rows = ((data ?? []) as Record<string, unknown>[])
    .filter(isPublicPortalReleaseRow)
    .map((r) => ({
      id: Number(r.id),
      slug: String(r.slug ?? ""),
      title: String(r.title ?? "(untitled)"),
      artist: String(r.artist ?? ""),
      type: String(r.type ?? ""),
      status: String(r.status ?? ""),
      releaseDate: String(r.release_date ?? ""),
      coverUrl: typeof r.cover_url === "string" && r.cover_url.trim() !== "" ? r.cover_url : null,
    }));
  return { rows, error: "" };
}

/**
 * Same duplicate rule as the public site (mergeReleases): a portal row
 * duplicates a CMS row when the slug matches or normalised
 * title+artist+release_date matches -- and then the CMS copy is the one
 * that shows on the site. The admin shows both rows and badges the
 * portal one, so nothing on the site is invisible here.
 */
export function portalReleaseDuplicatesCms(portal: PortalAdminRelease, cmsRows: Row[]): boolean {
  const portalKey = releaseIdentityKey({
    slug: portal.slug,
    title: portal.title,
    artist: portal.artist,
    releaseDate: portal.releaseDate,
  });
  return cmsRows.some((r) => {
    const slug = String(r.slug ?? "").trim().toLowerCase();
    if (slug !== "" && slug === portal.slug.trim().toLowerCase()) return true;
    return (
      releaseIdentityKey({
        slug,
        title: String(r.title ?? ""),
        artist: String(r.artist ?? ""),
        releaseDate: String(r.release_date ?? ""),
      }) === portalKey
    );
  });
}
