import type { SupabaseClient } from "@supabase/supabase-js";

import {
  isPublicPortalReleaseRow,
  releaseIdentityKey,
  type PortalPullRow,
} from "@/lib/portalReleases";

import type { Row } from "./cms";

/**
 * Artist Tools releases as the website admin sees them, for the
 * Artist Tools -> Admin -> Main Site flow.
 *
 * Read ONLY through public.portal_pull_releases -- Approved / Scheduled
 * / Live, dated, visible artist, public fields only (see
 * supabase/admin-pull-migration.sql). Never raw portal_releases: a
 * release still In review (or Submitted / Changes requested) must not
 * appear or be pullable here, and no private portal fields (notes,
 * lyrics, splits, money, UPC) are selected.
 *
 * Pre-migration the pull view does not exist yet: fall back to the
 * public view so the panel still lists what is on the main site, with
 * pullAvailable=false and an honest "run the migration" state.
 */
export type PortalAdminRelease = PortalPullRow & {
  releaseDate: string;
  coverUrl: string | null;
};

export type PortalAdminFetch = {
  rows: PortalAdminRelease[];
  error: string;
  /** False until supabase/admin-pull-migration.sql has run. */
  pullAvailable: boolean;
};

const PULL_COLUMNS =
  "id, slug, title, artist, artist_id, artist_slug, type, status, release_date, cover_url, spotify_url, apple_music_url, youtube_url";
// Added by supabase/delete-sticks-migration.sql; queried separately so
// Admin keeps working (without tombstones) until it runs.
const PULL_COLUMNS_WITH_SUPPRESSED = `${PULL_COLUMNS}, suppressed`;

function mapRow(r: Record<string, unknown>): PortalAdminRelease {
  const text = (v: unknown) =>
    typeof v === "string" && v.trim() !== "" ? v : null;
  return {
    id: Number(r.id),
    slug: String(r.slug ?? ""),
    title: String(r.title ?? "(untitled)"),
    artist: String(r.artist ?? ""),
    artist_id: r.artist_id == null ? null : Number(r.artist_id),
    artist_slug: text(r.artist_slug),
    type: String(r.type ?? "Single"),
    status: String(r.status ?? ""),
    release_date: String(r.release_date ?? ""),
    releaseDate: String(r.release_date ?? ""),
    cover_url: text(r.cover_url),
    coverUrl: text(r.cover_url),
    spotify_url: text(r.spotify_url),
    apple_music_url: text(r.apple_music_url),
    youtube_url: text(r.youtube_url),
    suppressed: r.suppressed === true,
  };
}

export async function fetchPortalAdminReleases(
  supabase: SupabaseClient
): Promise<PortalAdminFetch> {
  const pullWithSuppressed = await supabase
    .from("portal_pull_releases")
    .select(PULL_COLUMNS_WITH_SUPPRESSED)
    .order("release_date", { ascending: false });
  // Pre-delete-sticks-migration view has no suppressed column yet.
  const pull = pullWithSuppressed.error
    ? await supabase
        .from("portal_pull_releases")
        .select(PULL_COLUMNS)
        .order("release_date", { ascending: false })
    : pullWithSuppressed;
  if (!pull.error) {
    return {
      rows: ((pull.data ?? []) as Record<string, unknown>[])
        .filter(isPublicPortalReleaseRow)
        .map(mapRow),
      error: "",
      pullAvailable: true,
    };
  }
  // Migration not run yet (or view unreachable): read-only fallback so
  // Admin still sees what the main site shows.
  const pub = await supabase
    .from("portal_public_releases")
    .select(PULL_COLUMNS)
    .order("release_date", { ascending: false });
  if (pub.error) return { rows: [], error: pub.error.message, pullAvailable: false };
  return {
    rows: ((pub.data ?? []) as Record<string, unknown>[])
      .filter(isPublicPortalReleaseRow)
      .map(mapRow),
    error: "",
    pullAvailable: false,
  };
}

export type PullSummary = { imported: number; updated: number; skipped: number };

/**
 * Pull one portal release (or all, when id is null) into the CMS.
 * The RPC is admin-gated server-side (portal_is_admin) and upserts by
 * portal_release_id, so re-pulling updates the same row and preserves
 * Admin-owned fields (featured, sort, descriptions, presave, visible).
 */
export async function pullPortalReleases(
  supabase: SupabaseClient,
  portalReleaseId: number | null
): Promise<{ summary: PullSummary | null; error: string }> {
  const { data, error } = await supabase.rpc("admin_pull_portal_releases", {
    p_portal_release_id: portalReleaseId,
  });
  if (error) return { summary: null, error: error.message };
  const d = (data ?? {}) as Record<string, unknown>;
  return {
    summary: {
      imported: Number(d.imported ?? 0),
      updated: Number(d.updated ?? 0),
      skipped: Number(d.skipped ?? 0),
    },
    error: "",
  };
}

/** Hide a pulled CMS copy (off the main site; row kept in Admin). */
export async function unpublishPulledRelease(
  supabase: SupabaseClient,
  cmsId: number
): Promise<string> {
  const { error } = await supabase
    .from("releases")
    .update({ visible: false })
    .eq("id", cmsId);
  return error ? error.message : "";
}

/**
 * Delete a pulled CMS copy AND tombstone the portal release, so the
 * delete sticks: the public fallback stops re-serving it and pull-all
 * never re-imports it, until it is restored in Admin. (Before
 * supabase/delete-sticks-migration.sql, deleting the CMS copy simply
 * returned a still-approved release to the fallback -- it came back.)
 * Tombstone first: if that fails, nothing is deleted and the caller
 * shows the error, rather than a delete that silently resurrects.
 */
export async function removePulledRelease(
  supabase: SupabaseClient,
  cmsId: number,
  portalReleaseId?: number | null,
  title?: string,
  artist?: string
): Promise<string> {
  if (portalReleaseId != null && Number.isFinite(Number(portalReleaseId))) {
    const { error: suppressError } = await supabase.rpc(
      "admin_suppress_portal_release",
      {
        p_portal_release_id: Number(portalReleaseId),
        p_title: title ?? null,
        p_artist: artist ?? null,
      }
    );
    if (suppressError) {
      return `Couldn't make the delete stick (${suppressError.message}). Run supabase/delete-sticks-migration.sql in the Supabase SQL Editor (project zgjadklledqbldrmyymy), then delete again. Nothing was deleted.`;
    }
  }
  const { error } = await supabase.from("releases").delete().eq("id", cmsId);
  return error ? error.message : "";
}

export type SuppressedPortalRelease = {
  portal_release_id: number;
  title: string | null;
  artist: string | null;
  suppressed_at: string;
};

/** Tombstoned releases, for the restore list. [] pre-migration. */
export async function fetchSuppressedPortalReleases(
  supabase: SupabaseClient
): Promise<SuppressedPortalRelease[]> {
  const { data, error } = await supabase
    .from("portal_release_suppressions")
    .select("portal_release_id, title, artist, suppressed_at")
    .order("suppressed_at", { ascending: false });
  if (error) return [];
  return (data ?? []) as SuppressedPortalRelease[];
}

/** Undo a tombstone: the release can show / be pulled again. */
export async function restorePortalRelease(
  supabase: SupabaseClient,
  portalReleaseId: number
): Promise<string> {
  const { error } = await supabase.rpc("admin_restore_portal_release", {
    p_portal_release_id: portalReleaseId,
  });
  return error ? error.message : "";
}

/**
 * Same duplicate rule as the public site (mergeReleases): a portal row
 * duplicates a CMS row when the slug matches or normalised
 * title+artist+release_date matches. Linked (pulled) rows are the same
 * release by portal_release_id, not a "duplicate".
 */
export function portalReleaseDuplicatesCms(portal: PortalAdminRelease, cmsRows: Row[]): boolean {
  const portalKey = releaseIdentityKey({
    slug: portal.slug,
    title: portal.title,
    artist: portal.artist,
    releaseDate: portal.releaseDate,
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
