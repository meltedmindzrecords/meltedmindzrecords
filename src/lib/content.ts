import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import {
  normalizeHiddenTabs,
  normalizeLinkOrder,
  normalizeTabColor,
  normalizeTabFont,
  normalizeTheme,
  type LinkBioSettings,
} from "@/lib/linkBio";
import {
  isPublicPortalReleaseRow,
  mergeReleases,
  releaseDateKey,
} from "@/lib/portalReleases";
import { releaseInstant } from "@/lib/time";

export type { LinkBioKey, LinkBioSettings, LinkBioTheme } from "@/lib/linkBio";

export { LABEL_TIME_ZONE, releaseInstant } from "@/lib/time";

/*
 * Site content (artists, team, releases) comes from Supabase tables so it can
 * be edited in the Supabase Table Editor without touching code.
 *
 * If Supabase is not configured, unreachable, or a table is empty, the site
 * falls back to the built-in content below, so the site never breaks.
 * Tables and seed rows: see supabase/cms.sql.
 *
 * Flow: Artist Tools -> Website Admin -> Main Site. Releases pulled
 * into Admin are served from the CMS copy. Releases not yet pulled
 * merge in from the Artist Portal's public fallback view
 * (public.portal_public_releases -- Approved/Scheduled/Live, dated,
 * visible artist only; see supabase/website-release-sync-migration.sql).
 * CMS rows win duplicates. Before that migration runs, the view is
 * missing, the portal fetch returns [], and releases behave exactly as
 * they did with the CMS alone.
 */

export type Artist = {
  /** Supabase row id (null for the built-in fallback artists). Needed to load the artist's link-in-bio settings. */
  id: number | null;
  slug: string;
  name: string;
  genre: string;
  bio: string;
  image: string;
  spotifyUrl: string | null;
  appleMusicUrl: string | null;
  youtubeUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  /** The artist's shop. When set, a shopping-bag icon leads the social row. */
  shopUrl: string | null;
  facebookUrl: string | null;
  xUrl: string | null;
  amazonMusicUrl: string | null;
  websiteUrl: string | null;
  /** True when the artist has moved to the Legacy Artists roster. */
  isLegacy: boolean;
  /** Old page addresses that now redirect to this artist. */
  previousSlugs?: string[];
};

export type TeamMember = {
  name: string;
  title: string;
  bio: string;
  image: string | null;
};

export type Release = {
  slug: string;
  title: string;
  artist: string;
  /**
   * Roster artist id/slug when the source knows them (portal releases
   * always do; CMS rows only if the table carries them). Lets
   * releasesFor() match by identity instead of free-text name alone.
   */
  artistId?: number | null;
  artistSlug?: string | null;
  type: string;
  releaseDate: string;
  cover: string;
  description: string;
  shortDescription: string;
  about: string;
  link: string | null;
  spotifyUrl: string | null;
  appleMusicUrl: string | null;
  youtubeUrl: string | null;
  featured: boolean;
  /** Pre-save links for a release that is not out yet (general smart link, Spotify, Apple Music). */
  presaveUrl: string | null;
  presaveSpotifyUrl: string | null;
  presaveAppleMusicUrl: string | null;
  /**
   * The exact moment it comes out (ISO, UTC): release_date at release_time
   * (or midnight) in the label's time zone. Null when the date is not a plain
   * YYYY-MM-DD.
   */
  releaseAt: string | null;
};

/* ------------------------------------------------------------------ */
/* Built-in fallback content (matches the site before the CMS)         */
/* ------------------------------------------------------------------ */

const noLinks = {
  spotifyUrl: null,
  appleMusicUrl: null,
  youtubeUrl: null,
  instagramUrl: null,
  tiktokUrl: null,
  shopUrl: null,
  facebookUrl: null,
  xUrl: null,
  amazonMusicUrl: null,
  websiteUrl: null,
};

export const fallbackArtists: Artist[] = [
  {
    id: null,
    slug: "lil-rappy",
    name: "B1AK3",
    genre: "Melodic Rap / Hip-Hop",
    image: "/artists/lil-rappy.jpg",
    bio: "B1AK3 delivers melodic energy, creative songwriting, and a unique voice within modern hip-hop.",
    spotifyUrl: "https://open.spotify.com/artist/6thRj8cKZfWpkslddej5qx",
    appleMusicUrl: "https://music.apple.com/us/artist/lil-rappy/1715891963",
    youtubeUrl: null,
    instagramUrl: "https://www.instagram.com/b1ak3.music/",
    tiktokUrl: null,
    shopUrl: null,
    facebookUrl: null,
    xUrl: null,
    amazonMusicUrl: null,
    websiteUrl: null,
    isLegacy: false,
  },
  {
    id: null,
    slug: "rachel-ann",
    name: "Rachel Ann",
    genre: "Alternative / Pop-Punk",
    image: "/artists/rachel-ann.jpg",
    bio: "Rachel Ann brings powerful emotion, alternative influences, and a distinctive sound to the Melted Mindz roster.",
    ...noLinks,
    isLegacy: false,
  },
  {
    id: null,
    slug: "okay-boomhauer",
    name: "Okay Boomhauer",
    genre: "Rock / Alternative (Band)",
    image: "/artists/okay-boomhauer.jpg",
    bio: "Okay Boomhauer delivers a rock-driven sound with alternative influences and a unique band identity.",
    spotifyUrl: "https://open.spotify.com/artist/799cPO1eCIgjzX6qvHtXxT",
    appleMusicUrl: "https://music.apple.com/us/artist/okay-boomhauer/1587341062",
    youtubeUrl: "https://www.youtube.com/@okayboomhauer",
    instagramUrl: "https://www.instagram.com/okayboomhauer/",
    tiktokUrl: "https://www.tiktok.com/@okayboomhauer",
    shopUrl: null,
    facebookUrl: null,
    xUrl: null,
    amazonMusicUrl: null,
    websiteUrl: null,
    isLegacy: false,
  },
  {
    id: null,
    slug: "everstatic",
    name: "Everstatic",
    genre: "Alternative / Rock",
    image: "/artists/everstatic.jpg",
    bio: "Everstatic is an alternative rock artist bringing a distinctive sound, creative energy, and a modern approach to the Melted Mindz Records roster.",
    spotifyUrl: "https://open.spotify.com/artist/5lfGHhWeePLymISzdE3CGL",
    appleMusicUrl: "https://music.apple.com/us/artist/everstatic/6828028984",
    youtubeUrl: "https://www.youtube.com/@everstatic-official",
    instagramUrl: "https://www.instagram.com/everstatic.official/",
    tiktokUrl: "https://www.tiktok.com/@everstatic.official",
    shopUrl: null,
    facebookUrl: null,
    xUrl: null,
    amazonMusicUrl: null,
    websiteUrl: null,
    isLegacy: false,
  },
];

export const fallbackTeam: TeamMember[] = [
  {
    name: "Theodore Pirkle",
    title: "Founder & CEO",
    image: null,
    bio: "Founder and CEO of Melted Mindz Records, leading the label's vision, artist development, business strategy, and future growth.",
  },
  {
    name: "Alexandra Elizabeth",
    title: "Head of Business Affairs & Head of A&R",
    image: null,
    bio: "Head of Business Affairs and Head of A&R at Melted Mindz Records, focused on discovering talent, developing artists, creative direction, and supporting the long-term growth of the label's roster.",
  },
];

export const fallbackReleases: Release[] = [
  {
    slug: "still-with-me",
    title: "Still With Me",
    artist: "B1AK3",
    type: "Single",
    releaseDate: "July 28, 2026",
    cover: "/release%20covers/Still-With-Me.jpg",
    description:
      "Still With Me is a heartfelt release exploring perseverance, loyalty, and growth. Released through Melted Mindz Records, the song showcases emotional lyricism paired with cinematic production.",
    shortDescription:
      "An emotional release exploring loyalty, perseverance, and personal growth through melodic storytelling.",
    about:
      'Melted Mindz Records presents "Still With Me" by B1AK3. The release delivers melodic storytelling, emotional depth, and a unique sound that represents the next generation of independent music.',
    link: "https://too.fm/stillwithme",
    spotifyUrl: null,
    appleMusicUrl: null,
    youtubeUrl: null,
    featured: true,
    presaveUrl: null,
    presaveSpotifyUrl: null,
    presaveAppleMusicUrl: null,
    releaseAt: null,
  },
];

/* ------------------------------------------------------------------ */
/* Supabase                                                            */
/* ------------------------------------------------------------------ */

let client: SupabaseClient | null | undefined;

export function getSupabaseClient(): SupabaseClient | null {
  return getClient();
}

function getClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client =
    url && key
      ? createClient(url, key, { auth: { persistSession: false } })
      : null;
  return client;
}

type Row = Record<string, unknown>;

async function fetchRows(table: string): Promise<Row[] | null> {
  const supabase = getClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .eq("visible", true)
      .order("sort_order", { ascending: true });
    if (error) {
      console.warn(`[cms] ${table}: ${error.message} (using built-in content)`);
      return null;
    }
    // A successful empty result is real information (everything is hidden
    // or unpublished), not a failure: return [] so callers fail closed
    // instead of resurrecting built-in fallback content.
    return (data ?? []) as Row[];
  } catch (err) {
    console.warn(`[cms] ${table}: unreachable (using built-in content)`, err);
    return null;
  }
}

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" && v.trim() !== "" ? v.trim() : fallback;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "2026-04-24" (or an ISO timestamp) -> "April 24, 2026". Anything else is shown as typed. */
export function formatReleaseDate(v: unknown): string {
  const raw = str(v);
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(raw);
  if (!m) return raw;
  const month = MONTHS[Number(m[2]) - 1];
  const day = Number(m[3]);
  if (!month || day < 1 || day > 31) return raw;
  return `${month} ${day}, ${m[1]}`;
}

function opt(v: unknown): string | null {
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Fix missing spaces in CMS copy ("Alabama.Our" -> "Alabama. Our") without rewriting it. */
export function cleanCopy(text: string): string {
  return text.replace(/([.!?])([A-Z])/g, "$1 $2").replace(/\s+/g, " ").trim();
}

/**
 * Artists flagged Hidden On Website in Artist Tools/HQ must never reach the
 * public site, even if the separate website CMS row still has visible=true.
 * The CMS `visible` flag remains the general mechanism (fetchRows filters it
 * and RLS only exposes visible rows); this explicit guard covers the known
 * cross-system mismatch until the CMS row is corrected. Matching is by
 * normalised slug and name so a renamed slug cannot leak the artist.
 */
const HIDDEN_PUBLIC_ARTIST_SLUGS = new Set(["dj-alexxpiinksz"]);
const HIDDEN_PUBLIC_ARTIST_NAMES = new Set(["dj alexxpiinksz"]);

function normaliseArtistKey(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function isHiddenPublicArtist(input: { slug?: string; name?: string }): boolean {
  const slug = (input.slug ?? "").trim().toLowerCase();
  const name = normaliseArtistKey(input.name ?? "");
  return HIDDEN_PUBLIC_ARTIST_SLUGS.has(slug) || HIDDEN_PUBLIC_ARTIST_NAMES.has(name);
}

function mentionsHiddenPublicArtist(text: string): boolean {
  const normalised = ` ${normaliseArtistKey(text)} `;
  return [...HIDDEN_PUBLIC_ARTIST_NAMES].some((name) => normalised.includes(` ${name} `));
}

export async function getArtists(): Promise<Artist[]> {
  const rows = await fetchRows("artists");
  if (!rows) return fallbackArtists.filter((a) => !isHiddenPublicArtist(a));
  if (rows.length === 0) return [];
  const artists = rows
    .filter((r) => r.visible !== false)
    .map((r) => {
      const name = str(r.name);
      return {
        id: numId(r.id),
        slug: str(r.slug, slugify(name)),
        name,
        genre: str(r.genre),
        bio: cleanCopy(str(r.bio)),
        image: str(r.image_url, "/logo/Melted.Mindz.Records-Logo.jpg"),
        spotifyUrl: opt(r.spotify_url),
        appleMusicUrl: opt(r.apple_music_url),
        youtubeUrl: name === "B1AK3" && /lilrappy/i.test(str(r.youtube_url)) ? null : opt(r.youtube_url),
        instagramUrl: name === "B1AK3" && /lil_?rappy/i.test(str(r.instagram_url)) ? "https://www.instagram.com/b1ak3.music/" : opt(r.instagram_url),
        tiktokUrl: name === "B1AK3" && /lilrappy/i.test(str(r.tiktok_url)) ? null : opt(r.tiktok_url),
        // Null when the column is absent (before the detail-page migration
        // runs), so the site never breaks on the old schema.
        shopUrl: opt(r.shop_url),
        facebookUrl: opt(r.facebook_url),
        xUrl: opt(r.x_url),
        amazonMusicUrl: opt(r.amazon_music_url),
        websiteUrl: opt(r.website_url),
        // False when the column is absent (before the is_legacy migration
        // runs), so the site never breaks on the old schema.
        isLegacy: r.is_legacy === true,
        previousSlugs: Array.isArray(r.previous_slugs)
          ? (r.previous_slugs as unknown[]).filter((s): s is string => typeof s === "string" && s !== "")
          : [],
      };
    })
    .filter((a) => a.name && a.slug && !isHiddenPublicArtist(a));
  return artists;
}

export async function getArtist(slug: string): Promise<Artist | null> {
  const artists = await getArtists();
  return artists.find((a) => a.slug === slug) ?? null;
}

/** A Supabase bigint id as a number, or null when it isn't one. */
function numId(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && /^\d+$/.test(v.trim())) return Number(v.trim());
  return null;
}

/**
 * An artist's link-in-bio settings (public.artist_link_bio_settings).
 * Null when there is no row, the artist has no id (built-in fallback), or
 * the table is absent (before the settings migration runs) — the page then
 * renders the default look, so the site never breaks on the old schema.
 * A row from before the tab-branding migration (no tab columns) is also
 * the default look: the normalizers fall back to the Vanity defaults.
 */
export async function getLinkBioSettings(artistId: number | null): Promise<LinkBioSettings | null> {
  if (!artistId) return null;
  const supabase = getClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("artist_link_bio_settings")
      .select("link_order,theme,tab_font,tab_color,hidden_tabs")
      .eq("artist_id", artistId)
      .maybeSingle();
    if (error) {
      console.warn(`[cms] artist_link_bio_settings: ${error.message} (using default link page)`);
      return null;
    }
    if (!data) return null;
    const row = data as Row;
    return {
      linkOrder: normalizeLinkOrder(row.link_order),
      theme: normalizeTheme(row.theme),
      tabFont: normalizeTabFont(row.tab_font),
      tabColor: normalizeTabColor(row.tab_color),
      hiddenTabs: normalizeHiddenTabs(row.hidden_tabs),
    };
  } catch (err) {
    console.warn("[cms] artist_link_bio_settings unreachable (using default link page)", err);
    return null;
  }
}

/** The artist whose OLD page address this was (their page moved), if any. */
export async function findMovedArtist(slug: string): Promise<Artist | null> {
  const artists = await getArtists();
  if (artists.some((a) => a.slug === slug)) return null;
  return artists.find((a) => a.previousSlugs?.includes(slug)) ?? null;
}

/** Scheduled rows (publish_at in the future) stay off the site until their time. */
function isLive(r: Row): boolean {
  const at = typeof r.publish_at === "string" ? Date.parse(r.publish_at) : NaN;
  return Number.isNaN(at) || at <= Date.now();
}

export async function getTeam(): Promise<TeamMember[]> {
  const rows = await fetchRows("team");
  if (!rows) return fallbackTeam;
  if (rows.length === 0) return [];
  const team = rows
    .map((r) => ({
      name: str(r.name),
      title: str(r.title),
      bio: cleanCopy(str(r.bio)),
      image: opt(r.image_url),
    }))
    .filter((m) => m.name);
  return team;
}

/** One website-shaped release row (public.releases or the portal view) -> Release. */
function mapReleaseRow(r: Row): Release {
  const title = str(r.title);
  const description = cleanCopy(str(r.description));
  return {
    slug: str(r.slug, slugify(title)),
    title,
    artist: str(r.artist),
    artistId: numId(r.artist_id),
    artistSlug: opt(r.artist_slug),
    type: str(r.type, "Single"),
    releaseDate: formatReleaseDate(r.release_date),
    // Portal artwork may be cover_url null (held in the private
    // artwork_path, which the view never exposes): default cover then.
    cover: str(r.cover_url, "/logo/Melted.Mindz.Records-Logo.jpg"),
    description,
    shortDescription: cleanCopy(str(r.short_description, description)),
    about: cleanCopy(str(r.about)),
    link: opt(r.link_url),
    spotifyUrl: opt(r.spotify_url),
    appleMusicUrl: opt(r.apple_music_url),
    youtubeUrl: opt(r.youtube_url),
    featured: r.featured === true,
    presaveUrl: opt(r.presave_url),
    presaveSpotifyUrl: opt(r.presave_spotify_url),
    presaveAppleMusicUrl: opt(r.presave_apple_music_url),
    releaseAt: releaseInstant(r.release_date, r.release_time),
  };
}

function isPublicRelease(release: Release): boolean {
  return (
    release.title !== "" &&
    !mentionsHiddenPublicArtist(release.artist) &&
    !isHiddenPublicArtist({ slug: release.artistSlug ?? undefined, name: release.artist })
  );
}

/**
 * Public Artist Portal releases (public.portal_public_releases).
 *
 * Error-isolated by design: a missing view (migration not run yet), an
 * unreachable Supabase, or no client configured all return [] -- never
 * null, never a throw -- so getReleases() can merge unconditionally and
 * the pre-migration site behaves exactly as it does today. The view
 * already gates on Approved/Scheduled/Live + dated + visible artist;
 * isPublicPortalReleaseRow re-checks status/date here as defence in
 * depth, so a release moved back to In review disappears from the site
 * within the pages' revalidate window (60s).
 */
export async function fetchPortalReleases(): Promise<Release[]> {
  const supabase = getClient();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("portal_public_releases")
      .select(
        "id, slug, title, artist, artist_id, artist_slug, type, status, release_date, release_time, cover_url, description, short_description, about, link_url, spotify_url, apple_music_url, youtube_url, presave_url, presave_spotify_url, presave_apple_music_url, featured, visible, sort_order"
      )
      .eq("visible", true)
      .order("sort_order", { ascending: true })
      .order("release_date", { ascending: false });
    if (error) {
      console.warn(`[cms] portal_public_releases: ${error.message} (no portal releases)`);
      return [];
    }
    return ((data ?? []) as Row[])
      .filter(isPublicPortalReleaseRow)
      .map(mapReleaseRow)
      .filter(isPublicRelease);
  } catch (err) {
    console.warn("[cms] portal_public_releases unreachable (no portal releases)", err);
    return [];
  }
}

/** Sortable instant for a release date; undated/unparseable sorts last (0). */
function releaseSortTime(release: Release): number {
  const key = releaseDateKey(release.releaseDate);
  const t = /^\d{4}-\d{2}-\d{2}$/.test(key)
    ? Date.parse(`${key}T00:00:00Z`)
    : Date.parse(release.releaseDate);
  return Number.isNaN(t) ? 0 : t;
}

/**
 * "date": newest first, undated last, stable for ties (CMS before
 * portal). "manual": the order given -- CMS drag order first, then
 * portal releases (they carry no manual position, sort_order 100).
 */
function sortReleases(releases: Release[], order: "date" | "manual"): Release[] {
  if (order === "manual") return releases;
  return releases
    .map((r, i) => ({ r, i, t: releaseSortTime(r) }))
    .sort((a, b) => b.t - a.t || a.i - b.i)
    .map((x) => x.r);
}

export async function getReleases(order: "date" | "manual" = "date"): Promise<Release[]> {
  const [fetched, portal] = await Promise.all([
    fetchRows("releases"),
    fetchPortalReleases(),
  ]);
  const rows = fetched?.filter(isLive) ?? null;
  if (!rows) {
    // CMS unreachable/unconfigured: real portal releases beat the
    // built-in fallback; with none, fallback behaves as it always has.
    if (portal.length > 0) return sortReleases(portal, order);
    return fallbackReleases.filter((r) => !mentionsHiddenPublicArtist(r.artist));
  }
  // A successful CMS read (even an empty one) is real information:
  // merge portal releases in, CMS winning duplicates, and return []
  // only when both sources are genuinely empty -- never resurrect the
  // built-in fallback over a successful empty read.
  const cms = rows.map(mapReleaseRow).filter(isPublicRelease);
  return sortReleases(mergeReleases(cms, portal), order);
}

/** Not out yet: its release moment is still ahead. */
export function isUpcoming(release: Release, now = Date.now()): boolean {
  if (!release.releaseAt) return false;
  return Date.parse(release.releaseAt) > now;
}

/** Releases that are not out yet, soonest first. */
export function upcomingReleases(releases: Release[], now = Date.now()): Release[] {
  return releases
    .filter((r) => isUpcoming(r, now))
    .sort((a, b) => Date.parse(a.releaseAt!) - Date.parse(b.releaseAt!));
}

/** Releases that are already out (or have no exact date), in the order given. */
export function outReleases(releases: Release[], now = Date.now()): Release[] {
  return releases.filter((r) => !isUpcoming(r, now));
}

/**
 * The featured release: the one picked in /admin/homepage, else the first row
 * marked featured, else the newest release that is already out. A release
 * that is still coming soon only takes the spot when it was picked.
 */
export function pickFeatured(releases: Release[], choice = "auto", now = Date.now()): Release {
  const picked = choice && choice !== "auto" ? releases.find((r) => r.slug === choice) : undefined;
  if (picked) return picked;
  const marked = releases.find((r) => r.featured);
  if (marked) return marked;
  const out = outReleases(releases, now);
  const pool = out.length > 0 ? out : releases;
  const newest = [...pool].sort(
    (a, b) => (Date.parse(b.releaseDate) || 0) - (Date.parse(a.releaseDate) || 0)
  );
  return newest[0] ?? releases[0];
}

/**
 * next/image optimizes local files and Supabase Storage images.
 * Any other web address (pasted from elsewhere) is shown as-is.
 */
export function isOptimizable(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    return new URL(src).hostname.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}


function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * Releases credited to an artist. Portal releases carry the roster
 * artist's id and slug, so match those first (id, then slug including
 * previous slugs after a rename); fall back to the original free-text
 * name match for CMS rows, which credit the artist by typed name.
 */
export function releasesFor(artist: Artist, releases: Release[]): Release[] {
  return releases.filter((r) => {
    if (artist.id != null && r.artistId != null && r.artistId === artist.id) return true;
    if (
      r.artistSlug &&
      (r.artistSlug === artist.slug || (artist.previousSlugs ?? []).includes(r.artistSlug))
    ) {
      return true;
    }
    return r.artist
      .split(/,|&| x | feat\.? | ft\.? /i)
      .some((part) => sameName(part, artist.name));
  });
}

/** The roster artist a release belongs to, if any. */
export function artistFor(release: Release, artists: Artist[]): Artist | null {
  return artists.find((a) => releasesFor(a, [release]).length > 0) ?? null;
}

/** Pre-save buttons: one per filled platform; just "Pre-save" when only the general link is set. */
export function presaveLinks(release: Release): { label: string; href: string }[] {
  const out: { label: string; href: string }[] = [];
  if (release.presaveSpotifyUrl) out.push({ label: "Pre-save on Spotify", href: release.presaveSpotifyUrl });
  if (release.presaveAppleMusicUrl) out.push({ label: "Pre-save on Apple Music", href: release.presaveAppleMusicUrl });
  if (release.presaveUrl) out.push({ label: out.length > 0 ? "Pre-save (all platforms)" : "Pre-save", href: release.presaveUrl });
  return out;
}

/** The normal streaming buttons for a release. */
export function streamLinks(release: Release): { label: string; href: string | null }[] {
  return [
    { label: "Listen now", href: release.link },
    { label: "Spotify", href: release.spotifyUrl },
    { label: "Apple Music", href: release.appleMusicUrl },
    { label: "YouTube", href: release.youtubeUrl },
  ];
}

/** First available listen link for a release. */
export function listenLink(release: Release): string | null {
  return release.link ?? release.spotifyUrl ?? release.appleMusicUrl ?? release.youtubeUrl;
}


/* ------------------------------------------------------------------ */
/* News (table: public.news, edited at /admin)                         */
/* ------------------------------------------------------------------ */

export type NewsItem = {
  slug: string;
  title: string;
  category: string;
  date: string;
  description: string;
  link: string | null;
  image: string | null;
};

export const fallbackNews: NewsItem[] = [
  {
    slug: "the-next-chapter-welcoming-lil-rappy",
    title: "The Next Chapter of Melted Mindz Records: Welcoming B1AK3",
    date: "Mar 29, 2026",
    category: "Press Release",
    description:
      "Melted Mindz Records announces the next chapter of the label with the welcoming of B1AK3, highlighting the artist's journey and the continued growth of the Melted Mindz Records roster.",
    link: "https://meltedmindzrecords.substack.com/p/the-next-chapter-of-melted-mindz",
    image: null,
  },
  {
    slug: "the-sonic-architect-welcoming-lucius",
    title: "The Sonic Architect: Welcoming Lucius",
    date: "Mar 29, 2026",
    category: "Press Release",
    description:
      "Melted Mindz Records welcomes Lucius and introduces a new creative force to the label family.",
    link: "https://meltedmindzrecords.substack.com/p/the-sonic-architect-welcoming-lucius",
    image: null,
  },
  {
    slug: "from-the-swamp-to-the-world-okay-boomhauer",
    title: "From The Swamp To The World: Okay Boomhauer",
    date: "Jul 8, 2026",
    category: "Press Release",
    description:
      "Melted Mindz Records highlights Okay Boomhauer and the creative vision behind the artist.",
    link: "https://open.substack.com/pub/meltedmindzrecords/p/from-the-swamp-to-the-world-okay",
    image: null,
  },
  {
    slug: "in-the-grip-of-the-undead-gutzombie",
    title: "In The Grip Of The Undead: GutZombie",
    date: "Jul 8, 2026",
    category: "Press Release",
    description:
      "Melted Mindz Records showcases GutZombie and their unique artistic identity.",
    link: "https://open.substack.com/pub/meltedmindzrecords/p/in-the-grip-of-the-undead-gutzombie",
    image: null,
  },
];

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-03-29" -> "Mar 29, 2026". */
function formatShortDate(v: unknown): string {
  const raw = str(v);
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (!m) return raw;
  const month = SHORT_MONTHS[Number(m[2]) - 1];
  return month ? `${month} ${Number(m[3])}, ${m[1]}` : raw;
}

/** Newest first, whatever order the CMS rows are in. Undated items go last. */
export function sortNews(items: NewsItem[]): NewsItem[] {
  return [...items].sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
}

export async function getNews(): Promise<NewsItem[]> {
  const fetched = await fetchRows("news");
  const rows = fetched?.filter(isLive) ?? null;
  if (!rows)
    return sortNews(fallbackNews.filter((n) => !mentionsHiddenPublicArtist(`${n.title} ${n.description}`)));
  if (rows.length === 0) return [];
  const items = rows
    .map((r) => {
      const title = str(r.title);
      return {
        slug: str(r.slug, slugify(title)),
        title,
        category: str(r.category, "News"),
        date: formatShortDate(r.published_on),
        description: cleanCopy(str(r.description)),
        link: opt(r.link_url),
        image: opt(r.image_url),
      };
    })
    .filter((n) => n.title && !mentionsHiddenPublicArtist(`${n.title} ${n.description}`));
  return sortNews(items);
}


/* ------------------------------------------------------------------ */
/* Careers + internship listings (table: public.listings)              */
/* ------------------------------------------------------------------ */

export type Listing = {
  id: number;
  title: string;
  description: string;
  details: string;
  applyUrl: string | null;
};

/** Visible listings of one kind, in admin order. null = the table couldn't be read (use the built-in text). */
export async function getListings(kind: "career" | "internship"): Promise<Listing[] | null> {
  const supabase = getClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("listings")
      .select("*")
      .eq("kind", kind)
      .eq("visible", true)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });
    if (error) {
      console.warn(`[cms] listings: ${error.message} (using built-in content)`);
      return null;
    }
    return (data as Row[])
      .map((r) => ({
        id: Number(r.id),
        title: str(r.title),
        description: str(r.description),
        details: str(r.details),
        applyUrl: opt(r.apply_url),
      }))
      .filter((l) => l.title);
  } catch (err) {
    console.warn("[cms] listings unreachable (using built-in content)", err);
    return null;
  }
}
