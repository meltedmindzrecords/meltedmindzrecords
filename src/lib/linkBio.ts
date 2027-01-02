/*
 * Link-in-bio settings — the shared contract between the website and the
 * Artist Portal. Both sides edit the same row (public.artist_link_bio_settings);
 * the keys, labels, default order and themes below must stay identical on
 * both sides, or the two editors will disagree about what a page looks like.
 *
 * Table (migrations: supabase/artist-link-bio-settings.sql and
 * supabase/artist-link-bio-tab-branding.sql):
 *   artist_id bigint PRIMARY KEY REFERENCES public.artists(id) ON DELETE CASCADE
 *   link_order text[]  — NULL = the default order below; [] = show no links
 *   theme text NOT NULL DEFAULT 'midnight' CHECK (theme IN ('midnight','molten','bone'))
 *   tab_font text NOT NULL DEFAULT 'great-vibes'
 *     CHECK (tab_font IN ('great-vibes','sans','display','serif'))
 *   tab_color text  — NULL = unset, the theme's tab colours apply;
 *     otherwise a #RRGGBB brand colour for the tab text
 *   hidden_tabs text[] NOT NULL DEFAULT '{}'
 *     CHECK (hidden_tabs <@ '{shop,tour,listen,watch,signup}')
 *   updated_at timestamptz NOT NULL DEFAULT now()
 *   updated_by text NOT NULL DEFAULT 'label' CHECK (updated_by IN ('artist','label'))
 *
 * Conflict rule: last write wins (updated_at). The label resets to the
 * default by DELETING the row; no row is the same as the default.
 *
 * Tab branding: the Vanity structure (one full-screen hero, transparent
 * header, five nav tabs) stays, but the tabs' FONT, COLOUR and which
 * tabs show are the ARTIST's branding, chosen by the artist or the
 * label — never forced to the Vanity look. Until an artist picks
 * otherwise the defaults below reproduce the current Vanity look
 * exactly: Great Vibes script, no brand colour, all five tabs showing
 * (subject to a tab having something behind it — a tab with no URL or
 * data stays hidden either way, nothing is invented).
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

/**
 * The five nav tabs on a link page, in nav order. 'tour' and 'signup'
 * open slide-in panels; the other three link out to the artist's URLs.
 */
export const LINK_BIO_TABS = ["shop", "tour", "listen", "watch", "signup"] as const;

export type LinkBioTab = (typeof LINK_BIO_TABS)[number];

export const LINK_BIO_TAB_LABELS: Record<LinkBioTab, string> = {
  shop: "Shop",
  tour: "Tour",
  listen: "Listen",
  watch: "Watch",
  signup: "Signup",
};

/**
 * The four fonts the tabs can use. 'great-vibes' is the Vanity default
 * (Great Vibes script, loaded in the links layout). 'sans' is the
 * site's clean sans (Inter Tight, loaded in the root layout).
 * 'display' is the site's bold condensed grotesk (Roboto Flex, loaded
 * in the root layout). 'serif' is Playfair Display, loaded in the
 * links layout alongside Great Vibes. All four are real fonts already
 * in use or loaded by the site — no invented names.
 */
export const LINK_BIO_TAB_FONTS = ["great-vibes", "sans", "display", "serif"] as const;

export type LinkBioTabFont = (typeof LINK_BIO_TAB_FONTS)[number];

export const LINK_BIO_TAB_FONT_LABELS: Record<LinkBioTabFont, string> = {
  "great-vibes": "Vanity Script",
  sans: "Clean Sans",
  display: "Bold Display",
  serif: "Classic Serif",
};

export const LINK_BIO_TAB_FONT_DESCRIPTIONS: Record<LinkBioTabFont, string> = {
  "great-vibes": "Flowing script — the look the pages have now.",
  sans: "Clean sans-serif, the site's body font.",
  display: "Bold condensed grotesk, the site's display face.",
  serif: "Classic serif, elegant and editorial.",
};

export type LinkBioSettings = {
  /** Null = default order (no row, or link_order NULL). */
  linkOrder: LinkBioKey[] | null;
  theme: LinkBioTheme;
  /** The tabs' font; 'great-vibes' when unset (the Vanity look). */
  tabFont: LinkBioTabFont;
  /** The artist's brand colour for the tab text (#RRGGBB), or null = theme colours. */
  tabColor: string | null;
  /** Tabs the artist hid; [] = show every tab that has something behind it. */
  hiddenTabs: LinkBioTab[];
};

export function isLinkBioKey(v: unknown): v is LinkBioKey {
  return typeof v === "string" && (LINK_BIO_KEYS as readonly string[]).includes(v);
}

export function isLinkBioTheme(v: unknown): v is LinkBioTheme {
  return typeof v === "string" && (LINK_BIO_THEMES as readonly string[]).includes(v);
}

export function isLinkBioTabFont(v: unknown): v is LinkBioTabFont {
  return typeof v === "string" && (LINK_BIO_TAB_FONTS as readonly string[]).includes(v);
}

export function isLinkBioTab(v: unknown): v is LinkBioTab {
  return typeof v === "string" && (LINK_BIO_TABS as readonly string[]).includes(v);
}

/** A stored tab colour (#RRGGBB), or null when it is missing or malformed. */
export function normalizeTabColor(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const hex = raw.trim();
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : null;
}

/** A stored hidden_tabs list, cleaned up: unknown tabs dropped, duplicates removed. */
export function normalizeHiddenTabs(raw: unknown): LinkBioTab[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<LinkBioTab>();
  const out: LinkBioTab[] = [];
  for (const v of raw) {
    if (isLinkBioTab(v) && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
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

/** A stored tab font, or 'great-vibes' when it is missing or unknown. */
export function normalizeTabFont(raw: unknown): LinkBioTabFont {
  return isLinkBioTabFont(raw) ? raw : "great-vibes";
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
