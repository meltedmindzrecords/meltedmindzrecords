/*
 * Pure merge logic for portal -> website release sync.
 *
 * The website reads two release sources in the shared Supabase project:
 *   - public.releases            (the website CMS, edited in /admin)
 *   - public.portal_public_releases (a view over the Artist Portal's
 *     portal_releases, Approved/Scheduled/Live + dated + visible artist
 *     only -- see supabase/website-release-sync-migration.sql)
 *
 * This module holds the side-effect-free parts (which portal rows are
 * public, and how the two lists merge) so they can be unit-tested with
 * fixtures: scripts/portal-releases.test.mjs (`npm test`).
 */

/**
 * Placeholder shown when a release (or artist) has no artwork yet: the
 * label logo, substituted by content.ts when cover_url / image_url is
 * empty. It is a sentinel, not real artwork -- surfaces that would
 * present it as a cover (hero poster, share image) must guard with
 * isPlaceholderCover / realCover, and the merge below backfills over it
 * from the portal copy. Defined here (the pure module) and re-exported
 * from content.ts so the fixture tests can import it without Supabase.
 */
export const FALLBACK_LOGO_PATH = "/logo/Melted.Mindz.Records-Logo.jpg";

/** True when a cover value is empty or just the fallback-logo sentinel. */
export function isPlaceholderCover(cover: string | null | undefined): boolean {
  const value = typeof cover === "string" ? cover.trim() : "";
  // Filename match, not just the exact path, so an absolute or
  // CDN-prefixed URL of the same logo is still recognised (SafeImage
  // has always guarded this way).
  return value === "" || value.includes("Melted.Mindz.Records-Logo");
}

/** The cover if it is real artwork, else null (for poster / OG guards). */
export function realCover(cover: string | null | undefined): string | null {
  return isPlaceholderCover(cover) ? null : (cover as string).trim();
}

/** Portal statuses that may appear on the public website. */
export const PUBLIC_PORTAL_RELEASE_STATUSES = ["Approved", "Scheduled", "Live"] as const;

/**
 * Defence in depth behind the view's WHERE clause: a portal row is only
 * public when its status is Approved/Scheduled/Live AND it has a release
 * date. Anything still "In review" (or Submitted / Changes requested),
 * and anything Approved but undated, stays off the site -- an undated
 * row would render as "Out now", which would be untrue.
 */
export function isPublicPortalReleaseRow(row: Record<string, unknown>): boolean {
  const status = typeof row.status === "string" ? row.status.trim() : "";
  const releaseDate = typeof row.release_date === "string" ? row.release_date.trim() : "";
  return (
    (PUBLIC_PORTAL_RELEASE_STATUSES as readonly string[]).includes(status) &&
    releaseDate !== ""
  );
}

/** The fields duplicate detection needs; the site's Release type satisfies this. */
export type ReleaseIdentity = {
  slug: string;
  title: string;
  artist: string;
  /** Display date as mapped for the site, e.g. "July 28, 2026". */
  releaseDate: string;
  /** Cover artwork URL, or FALLBACK_LOGO_PATH when there is none yet.
   *  Optional: identity-only callers (pull dedupe) may not carry one;
   *  the merge treats a missing cover as a placeholder. */
  cover?: string;
};

/**
 * Title key with featured-artist credits stripped: "Drown",
 * "Drown (feat. Gutzombie)", "Drown [ft Gutzombie]" and
 * "Drown - featuring Gutzombie" are the same release. Only the
 * featuring credit is removed -- the base title must still match
 * exactly, and artist + date are still required, so distinct
 * releases do not merge. (Dec 31, 2026: hand-made "Drown" +
 * pulled "Drown (feat. Gutzombie)" duplicated because the raw
 * titles differed.)
 */
export function normaliseTitleKey(value: string): string {
  const stripped = value
    .replace(/\(\s*(?:feat\.?|ft\.?|featuring)\b[^)]*\)/gi, " ")
    .replace(/\[\s*(?:feat\.?|ft\.?|featuring)\b[^\]]*\]/gi, " ")
    .replace(/\s[-–—]\s*(?:feat\.?|ft\.?|featuring)\b.*$/i, " ")
    .replace(/\s+(?:feat\.?|ft\.?|featuring)\s+.*$/i, " ");
  return normaliseKeyPart(stripped);
}

function normaliseKeyPart(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const MONTH_NUMBER: Record<string, string> = {
  january: "01",
  february: "02",
  march: "03",
  april: "04",
  may: "05",
  june: "06",
  july: "07",
  august: "08",
  september: "09",
  october: "10",
  november: "11",
  december: "12",
};

/**
 * A comparable YYYY-MM-DD key for a release date, whether it arrived as
 * an ISO date ("2026-07-28", the portal view) or the site's display
 * form ("July 28, 2026", a CMS row typed or formatted that way).
 * Anything else falls back to its normalised text, so identical typed
 * dates still match each other and different ones do not collide.
 */
export function releaseDateKey(releaseDate: string): string {
  const raw = releaseDate.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const long = /^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/.exec(raw);
  if (long) {
    const month = MONTH_NUMBER[long[1].toLowerCase()];
    if (month) return `${long[3]}-${month}-${long[2].padStart(2, "0")}`;
  }
  return normaliseKeyPart(raw);
}

/** Normalised title + artist + release date: "the same release" across sources. */
export function releaseIdentityKey(release: ReleaseIdentity): string {
  return [
    normaliseTitleKey(release.title),
    normaliseKeyPart(release.artist),
    releaseDateKey(release.releaseDate),
  ].join("|");
}

/**
 * Merge CMS releases with portal releases. The CMS row wins a
 * duplicate -- matched either by slug or by normalised
 * title+artist+release_date -- because the CMS copy is the one edited
 * for the website (description, links, featured). One exception, cover
 * only: when the CMS duplicate has no real artwork (empty, or the
 * fallback-logo sentinel content.ts substitutes) and the portal copy
 * does -- Artist Tools artwork published to the public portal-covers
 * bucket -- the CMS row is kept but takes the portal cover, so the
 * website always shows the album cover. A real CMS cover is never
 * overwritten. Portal rows
 * that duplicate nothing are appended in the order given; duplicates
 * within the portal list itself are left alone (the view's slug is
 * unique per portal id, so distinct portal rows are distinct releases).
 */
export function mergeReleases<T extends ReleaseIdentity>(cms: T[], portal: T[]): T[] {
  if (portal.length === 0) return cms;
  if (cms.length === 0) return portal;
  const merged = [...cms];
  const indexBySlug = new Map<string, number>();
  const indexByKey = new Map<string, number>();
  merged.forEach((r, i) => {
    const slug = r.slug.trim().toLowerCase();
    if (slug && !indexBySlug.has(slug)) indexBySlug.set(slug, i);
    const key = releaseIdentityKey(r);
    if (!indexByKey.has(key)) indexByKey.set(key, i);
  });
  const extra: T[] = [];
  for (const r of portal) {
    const slug = r.slug.trim().toLowerCase();
    const match =
      (slug ? indexBySlug.get(slug) : undefined) ?? indexByKey.get(releaseIdentityKey(r));
    if (match === undefined) {
      extra.push(r);
      continue;
    }
    // Cover backfill only: first real portal cover wins, inputs are
    // never mutated, and no other field is touched.
    if (isPlaceholderCover(merged[match].cover) && !isPlaceholderCover(r.cover)) {
      merged[match] = { ...merged[match], cover: r.cover };
    }
  }
  return [...merged, ...extra];
}

/* ------------------------------------------------------------------ */
/* Artist Tools -> Admin pull (admin_pull_portal_releases RPC).        */
/* Pure state logic so the panel and tests agree on what "pulled",     */
/* "update available" and "moved back" mean.                           */
/* ------------------------------------------------------------------ */

/** Portal-owned fields, exactly as stored in releases.portal_snapshot. */
export type PortalSnapshot = {
  title: string;
  artist: string;
  artist_id: number | null;
  artist_slug: string | null;
  type: string;
  status: string;
  release_date: string;
  cover_url: string | null;
  spotify_url: string | null;
  apple_music_url: string | null;
  youtube_url: string | null;
};

export type PortalPullRow = PortalSnapshot & {
  id: number;
  slug: string;
  /** True when Admin deleted this release and tombstoned it
   *  (portal_release_suppressions): never re-served, never re-pulled
   *  until restored in Admin. Absent pre-migration. */
  suppressed?: boolean;
};

export type CmsPullRow = {
  id?: number;
  slug?: unknown;
  title?: unknown;
  artist?: unknown;
  release_date?: unknown;
  visible?: unknown;
  portal_release_id?: unknown;
  portal_status?: unknown;
  portal_snapshot?: unknown;
};

export function portalSnapshotOf(row: PortalPullRow): PortalSnapshot {
  return {
    title: row.title,
    artist: row.artist,
    artist_id: row.artist_id,
    artist_slug: row.artist_slug,
    type: row.type,
    status: row.status,
    release_date: row.release_date,
    cover_url: row.cover_url,
    spotify_url: row.spotify_url,
    apple_music_url: row.apple_music_url,
    youtube_url: row.youtube_url,
  };
}

function snapshotEquals(a: unknown, b: PortalSnapshot): boolean {
  if (!a || typeof a !== "object") return false;
  const s = a as Record<string, unknown>;
  return (Object.keys(b) as (keyof PortalSnapshot)[]).every(
    (k) => (s[k] ?? null) === (b[k] ?? null)
  );
}

/** The CMS row linked to a portal release, if it has been pulled. */
export function linkedCmsRow<T extends CmsPullRow>(
  portal: PortalPullRow,
  cmsRows: T[]
): T | null {
  return (
    cmsRows.find((r) => Number(r.portal_release_id) === portal.id) ?? null
  );
}

export type PortalPullState =
  | "suppressed"
  | "not-pulled"
  | "pulled"
  | "update-available"
  | "pulled-hidden";

/**
 * Where a portal release sits in the Artist Tools -> Admin -> Main Site
 * flow. "pulled" = CMS copy exists and matches Artist Tools (the main
 * site serves the CMS copy). "update-available" = Artist Tools changed
 * a portal-owned field since the last pull. "pulled-hidden" = pulled
 * but hidden in Admin, so it is off the main site until shown again.
 */
export function portalPullState(
  portal: PortalPullRow,
  cmsRows: CmsPullRow[]
): PortalPullState {
  const cms = linkedCmsRow(portal, cmsRows);
  if (!cms) return portal.suppressed ? "suppressed" : "not-pulled";
  if (!snapshotEquals(cms.portal_snapshot, portalSnapshotOf(portal))) {
    return "update-available";
  }
  if (cms.visible === false) return "pulled-hidden";
  return "pulled";
}

/**
 * Pulled CMS rows whose portal release is no longer pullable (status
 * moved back to In review/Submitted, date removed, or artist hidden).
 * Admin flags these for unpublish/remove; nothing auto-deletes.
 */
export function orphanedPulledRows<T extends CmsPullRow>(
  portalRows: PortalPullRow[],
  cmsRows: T[]
): T[] {
  const pullable = new Set(portalRows.map((r) => r.id));
  return cmsRows.filter(
    (r) =>
      r.portal_release_id != null &&
      Number.isFinite(Number(r.portal_release_id)) &&
      !pullable.has(Number(r.portal_release_id))
  );
}

/**
 * Does an unlinked CMS row already represent this portal release
 * (same slug, or same normalised title+artist+date)? A hand-made copy
 * counts as "already in Admin": pull-all must skip it, never duplicate.
 */
export function portalDuplicatesCms(
  portal: PortalPullRow,
  cmsRows: CmsPullRow[]
): boolean {
  const portalKey = releaseIdentityKey({
    slug: portal.slug,
    title: portal.title,
    artist: portal.artist,
    releaseDate: portal.release_date,
  });
  return cmsRows.some((r) => {
    if (Number(r.portal_release_id) === portal.id) return false;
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

/**
 * The releases the top "Pull new releases from Artist Tools" button
 * imports: only ones not already in Admin in any form -- not pulled
 * (no linked CMS row), no hand-made CMS copy, and not tombstoned by
 * an Admin delete (suppressed releases stay deleted until restored).
 * Everything else is
 * skipped by pull-all; updating an already-pulled release is the
 * explicit per-release Pull update / Re-pull control.
 */
export function newPortalReleases<T extends PortalPullRow>(
  portalRows: T[],
  cmsRows: CmsPullRow[]
): T[] {
  return portalRows.filter(
    (r) =>
      portalPullState(r, cmsRows) === "not-pulled" &&
      !portalDuplicatesCms(r, cmsRows)
  );
}

