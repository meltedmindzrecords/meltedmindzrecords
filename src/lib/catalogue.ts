/*
 * Catalogue discipline for the public site (Direction B underneath the
 * roster wall): catalogue codes, year grouping and Behind The Scenes
 * notes, all derived from the real release rows the site already serves.
 *
 * Catalogue codes are an honest, derived scheme -- NOT a claim about
 * historic label numbering:
 *
 *     MMR-YYYY-NNN
 *
 * YYYY is the release year and NNN is the release's position within that
 * year when the year's dated releases are ordered by release date
 * (oldest first; same-day ties break by title, then slug, so the code
 * is deterministic). Undated releases get no code rather than an
 * invented one. Because codes are derived from the live catalogue,
 * adding a backdated release renumbers later releases in that year --
 * acceptable for a display code, and stated here so nobody mistakes it
 * for a permanent archival identifier.
 *
 * Pure module (no Supabase, no React) so it is fixture-tested by
 * scripts/catalogue.test.mjs (`npm test`).
 */

export type CatalogueRelease = {
  slug: string;
  title: string;
  artist: string;
  type?: string;
  /** Display date as mapped for the site, e.g. "July 28, 2026", or ISO. */
  releaseDate: string;
  description?: string;
  shortDescription?: string;
  about?: string;
};

export type ParsedDate = { year: number; month: number; day: number; key: string };

const MONTH_INDEX: Record<string, number> = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
};

/** "2026-07-28", "July 28, 2026" and "Jul 8, 2026" all parse; anything else is undated. */
export function parseReleaseDate(value: string | null | undefined): ParsedDate | null {
  const raw = (value ?? "").trim();
  if (!raw) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(raw);
  if (iso) return validDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const long = /^([A-Za-z]+)\.?\s+(\d{1,2}),\s*(\d{4})$/.exec(raw);
  if (long) {
    const month = MONTH_INDEX[long[1].toLowerCase()];
    if (month) return validDate(Number(long[3]), month, Number(long[2]));
  }
  return null;
}

function validDate(year: number, month: number, day: number): ParsedDate | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const key = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { year, month, day, key };
}

function compareDated(
  a: { release: CatalogueRelease; date: ParsedDate },
  b: { release: CatalogueRelease; date: ParsedDate },
): number {
  return (
    a.date.key.localeCompare(b.date.key) ||
    a.release.title.localeCompare(b.release.title, "en", { sensitivity: "base" }) ||
    a.release.slug.localeCompare(b.release.slug)
  );
}

/**
 * slug -> "MMR-YYYY-NNN" for every dated release, per the scheme above.
 * Undated releases are absent from the map (no code is shown for them).
 */
export function catalogueCodes(releases: CatalogueRelease[]): Map<string, string> {
  const dated = releases
    .map((release) => ({ release, date: parseReleaseDate(release.releaseDate) }))
    .filter((x): x is { release: CatalogueRelease; date: ParsedDate } => x.date !== null)
    .sort(compareDated);
  const counters = new Map<number, number>();
  const codes = new Map<string, string>();
  for (const { release, date } of dated) {
    const next = (counters.get(date.year) ?? 0) + 1;
    counters.set(date.year, next);
    codes.set(release.slug, `MMR-${date.year}-${String(next).padStart(3, "0")}`);
  }
  return codes;
}

/** One release's catalogue code, or null when it is undated. */
export function catalogueCodeFor(releases: CatalogueRelease[], slug: string): string | null {
  return catalogueCodes(releases).get(slug) ?? null;
}

export type YearGroup<T extends CatalogueRelease> = { year: string; releases: T[] };

/**
 * Releases grouped by release year, newest year first, newest release
 * first inside a year. Undated releases form a final "Undated" group so
 * nothing real is hidden; the group is omitted when empty.
 */
export function groupReleasesByYear<T extends CatalogueRelease>(releases: T[]): YearGroup<T>[] {
  const byYear = new Map<string, { release: T; date: ParsedDate | null }[]>();
  for (const release of releases) {
    const date = parseReleaseDate(release.releaseDate);
    const year = date ? String(date.year) : "Undated";
    const list = byYear.get(year) ?? [];
    list.push({ release, date });
    byYear.set(year, list);
  }
  const years = [...byYear.keys()].sort((a, b) => {
    if (a === "Undated") return 1;
    if (b === "Undated") return -1;
    return Number(b) - Number(a);
  });
  return years.map((year) => ({
    year,
    releases: (byYear.get(year) ?? [])
      .sort((a, b) => {
        if (a.date && b.date) return compareDated({ release: b.release, date: b.date }, { release: a.release, date: a.date });
        return a.release.title.localeCompare(b.release.title, "en", { sensitivity: "base" });
      })
      .map((x) => x.release),
  }));
}

export type BehindTheScenesNote = {
  slug: string;
  title: string;
  artist: string;
  /** Display date of the release the note belongs to. */
  date: string;
  note: string;
};

/**
 * Behind The Scenes notes, only from real dated release copy already in
 * the CMS/portal (about, then short description, then description --
 * first non-empty, and never a repeat of a note already used). No
 * release copy means no notes: callers render an honest empty state
 * instead of invented studio stories.
 */
export function behindTheScenesNotes(
  releases: CatalogueRelease[],
  limit = 4,
): BehindTheScenesNote[] {
  const seen = new Set<string>();
  const notes: BehindTheScenesNote[] = [];
  const dated = releases
    .map((release) => ({ release, date: parseReleaseDate(release.releaseDate) }))
    .filter((x): x is { release: CatalogueRelease; date: ParsedDate } => x.date !== null)
    .sort((a, b) => compareDated(b, a));
  for (const { release } of dated) {
    const note = [release.about, release.shortDescription, release.description]
      .map((v) => (v ?? "").trim())
      .find((v) => v.length > 0);
    if (!note) continue;
    const fingerprint = note.toLowerCase();
    if (seen.has(fingerprint)) continue;
    seen.add(fingerprint);
    notes.push({
      slug: release.slug,
      title: release.title,
      artist: release.artist,
      date: release.releaseDate,
      note,
    });
    if (notes.length >= limit) break;
  }
  return notes;
}

/** Campaign status line: "AVAILABLE NOW" once out, "OUT <date>" before. */
export function campaignStatus(upcoming: boolean, releaseDate: string): string {
  if (!upcoming) return "Available now";
  return releaseDate ? `Out ${releaseDate}` : "Coming soon";
}

/**
 * The image if it is real artwork/photography, else null. Empty values
 * and the label-logo placeholder substituted for missing artwork are
 * not photos: roster tiles fall back to typographic tiles and hero
 * posters are omitted rather than presenting the logo as a portrait.
 */
export function usableImage(src: string | null | undefined): string | null {
  const value = typeof src === "string" ? src.trim() : "";
  if (value === "" || value.includes("Melted.Mindz.Records-Logo")) return null;
  return value;
}
