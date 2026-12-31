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
};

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
    normaliseKeyPart(release.title),
    normaliseKeyPart(release.artist),
    releaseDateKey(release.releaseDate),
  ].join("|");
}

/**
 * Merge CMS releases with portal releases. The CMS row always wins a
 * duplicate -- matched either by slug or by normalised
 * title+artist+release_date -- because the CMS copy is the one edited
 * for the website (cover, description, links, featured). Portal rows
 * that duplicate nothing are appended in the order given; duplicates
 * within the portal list itself are left alone (the view's slug is
 * unique per portal id, so distinct portal rows are distinct releases).
 */
export function mergeReleases<T extends ReleaseIdentity>(cms: T[], portal: T[]): T[] {
  if (portal.length === 0) return cms;
  if (cms.length === 0) return portal;
  const cmsSlugs = new Set(cms.map((r) => r.slug.trim().toLowerCase()).filter(Boolean));
  const cmsKeys = new Set(cms.map(releaseIdentityKey));
  const extra = portal.filter(
    (r) =>
      !cmsSlugs.has(r.slug.trim().toLowerCase()) && !cmsKeys.has(releaseIdentityKey(r))
  );
  return [...cms, ...extra];
}
