/*
 * Link-in-bio settings — the shared contract between the website and the
 * Artist Portal. Both sides edit the same row (public.artist_link_bio_settings);
 * the keys, labels, default order and themes below must stay identical on
 * both sides, or the two editors will disagree about what a page looks like.
 *
 * Table (migration: supabase/artist-link-bio-settings.sql):
 *   artist_id bigint PRIMARY KEY REFERENCES public.artists(id) ON DELETE CASCADE
 *   link_order text[]  — NULL = the default order below; [] = show no links
 *   theme text NOT NULL DEFAULT 'midnight' CHECK (theme IN ('midnight','molten','bone'))
 *   updated_at timestamptz NOT NULL DEFAULT now()
 *   updated_by text NOT NULL DEFAULT 'label' CHECK (updated_by IN ('artist','label'))
 *
 * Conflict rule: last write wins (updated_at). The label resets to the
 * default by DELETING the row; no row is the same as the default.
 */

/** The ten link slots, in the default (curated) order. */
export const LINK_BIO_KEYS = [
  "spotify",
  "apple_music",
  "amazon_music",
  "youtube",
  "instagram",
  "tiktok",
  "x",
  "facebook",
  "shop",
  "website",
] as const;

export type LinkBioKey = (typeof LINK_BIO_KEYS)[number];

/** Button labels, matching the public link page. */
export const LINK_BIO_LABELS: Record<LinkBioKey, string> = {
  spotify: "Spotify",
  apple_music: "Apple Music",
  amazon_music: "Amazon Music",
  youtube: "YouTube",
  instagram: "Instagram",
  tiktok: "TikTok",
  x: "X",
  facebook: "Facebook",
  shop: "Shop",
  website: "Website",
};

/** The three looks a link page can have. */
export const LINK_BIO_THEMES = ["midnight", "molten", "bone"] as const;

export type LinkBioTheme = (typeof LINK_BIO_THEMES)[number];

export const LINK_BIO_THEME_LABELS: Record<LinkBioTheme, string> = {
  midnight: "Midnight",
  molten: "Molten",
  bone: "Bone",
};

export const LINK_BIO_THEME_DESCRIPTIONS: Record<LinkBioTheme, string> = {
  midnight: "Black page, white text — the default look.",
  molten: "Molten-red page, black buttons and text.",
  bone: "Off-white page, black buttons and text.",
};

/** The default order, as a fresh array (callers may reorder it). */
export const DEFAULT_LINK_ORDER: LinkBioKey[] = [...LINK_BIO_KEYS];

export type LinkBioSettings = {
  /** Null = default order (no row, or link_order NULL). */
  linkOrder: LinkBioKey[] | null;
  theme: LinkBioTheme;
};

export function isLinkBioKey(v: unknown): v is LinkBioKey {
  return typeof v === "string" && (LINK_BIO_KEYS as readonly string[]).includes(v);
}

export function isLinkBioTheme(v: unknown): v is LinkBioTheme {
  return typeof v === "string" && (LINK_BIO_THEMES as readonly string[]).includes(v);
}

/**
 * A stored link_order, cleaned up: unknown keys dropped, duplicates
 * removed, order kept. Null (or anything that isn't an array) means the
 * default order. An empty array stays empty — it means "show no links".
 */
export function normalizeLinkOrder(raw: unknown): LinkBioKey[] | null {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<LinkBioKey>();
  const out: LinkBioKey[] = [];
  for (const v of raw) {
    if (isLinkBioKey(v) && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

/** A stored theme, or 'midnight' when it is missing or unknown. */
export function normalizeTheme(raw: unknown): LinkBioTheme {
  return isLinkBioTheme(raw) ? raw : "midnight";
}

/**
 * Puts link items in the saved order. Null order = the order given.
 * Keys missing from the order are hidden; an empty order hides them all.
 */
export function orderLinkBio<T extends { key: LinkBioKey }>(
  items: T[],
  linkOrder: LinkBioKey[] | null,
): T[] {
  if (linkOrder === null) return items;
  const rank = new Map(linkOrder.map((k, i) => [k, i] as const));
  return items
    .filter((item) => rank.has(item.key))
    .sort((a, b) => rank.get(a.key)! - rank.get(b.key)!);
}
