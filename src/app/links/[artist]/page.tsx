import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import LinksArtistHero, {
  type LinksChrome,
} from "@/components/LinksArtistHero";
import {
  findMovedArtist,
  getArtist,
  getArtists,
  getLinkBioSettings,
  getReleases,
  isOptimizable,
  isUpcoming,
  listenLink,
  presaveLinks,
  releasesFor,
  type Artist,
  type Release,
} from "@/lib/content";
import {
  orderLinkBio,
  type LinkBioKey,
  type LinkBioTab,
  type LinkBioTabFont,
  type LinkBioTheme,
} from "@/lib/linkBio";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

type Props = { params: Promise<{ artist: string }> };

export async function generateStaticParams() {
  const artists = await getArtists();
  return artists.map((a) => ({ artist: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { artist } = await params;
  const info = await getArtist(artist);
  if (!info) return { title: "Artist not found" };
  return {
    title: `${info.name} | Links`,
    description: `${info.name} — music, videos and links from Melted Mindz Records.`,
    openGraph: { images: [info.image] },
  };
}

/** The artist's newest release, with the link a fan should land on. */
function latestRelease(artist: Artist, releases: Release[]) {
  // getReleases() is newest-first, so the first match is the latest.
  const rel = releasesFor(artist, releases)[0] ?? null;
  if (!rel) return null;
  if (isUpcoming(rel)) {
    const first = presaveLinks(rel)[0];
    if (!first) return null;
    return { release: rel, href: first.href, cta: "Pre-save" };
  }
  const href = listenLink(rel);
  if (!href) return null;
  return { release: rel, href, cta: "Listen now" };
}

/**
 * Theme → chrome mapping. The stored themes (midnight/molten/bone) do not
 * change. On this photo-full-bleed page the theme governs the CHROME, not
 * the photo: the header/nav text treatment and the slide-in panels.
 * The photo itself is never recoloured or washed with a theme colour.
 *
 * The footer bar does NOT vary by theme: it is Sony's footer on
 * vanityband.com verbatim — 13px "forevs", sans-serif, white text on
 * rgba(0,0,0,.6), "/" separators — with only the company swapped to
 * Melted Mindz Records. The "forevs" face is an Adobe Fonts face; the
 * site does not load it, so it falls back to the system sans-serif
 * (Vanity's own declared fallback) until the label adds its own Adobe
 * Fonts kit. Footer links are plain white with no underline and no
 * hover style, exactly as on Vanity.
 *
 * - midnight (default, the Vanity look): white nav text on the photo,
 *   white panels with black text and molten-red accents.
 * - molten: same white nav text and white panels, with molten-red
 *   (#ff3d2e) panel accents.
 * - bone: same white nav text on the photo, but the panels go
 *   off-white (#F2EFE8) with black text and molten-red accents kept
 *   as the label's red.
 */
const THEME_CHROME: Record<LinkBioTheme, LinksChrome> = {
  midnight: {
    navText: "text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.8)]",
    menuButton: "text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.8)]",
    menuPanel: "bg-black/85 text-white backdrop-blur-sm",
    footerBar: "bg-black/60 text-white font-['forevs',sans-serif]",
    footerLink: "",
    panel: "bg-white text-black",
    panelHeading: "text-5xl leading-none text-black",
    panelText: "text-black/80",
    panelClose: "text-2xl leading-none text-molten transition hover:opacity-70",
    signupButton: "bg-molten text-black transition hover:bg-black hover:text-white",
    signupInput:
      "border border-black/30 bg-white text-black placeholder:text-black/50 focus:border-black",
    panelFooterLink: "underline underline-offset-4",
  },
  molten: {
    navText: "text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.8)]",
    menuButton: "text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.8)]",
    menuPanel: "bg-white text-black",
    footerBar: "bg-black/60 text-white font-['forevs',sans-serif]",
    footerLink: "",
    panel: "bg-white text-black",
    panelHeading: "text-5xl leading-none text-black",
    panelText: "text-black/80",
    panelClose: "text-2xl leading-none text-molten transition hover:opacity-70",
    signupButton: "bg-molten text-black transition hover:bg-black hover:text-white",
    signupInput:
      "border border-black/30 bg-white text-black placeholder:text-black/50 focus:border-black",
    panelFooterLink: "underline underline-offset-4",
  },
  bone: {
    navText: "text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.8)]",
    menuButton: "text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.8)]",
    menuPanel: "bg-[#F2EFE8] text-black",
    footerBar: "bg-black/60 text-white font-['forevs',sans-serif]",
    footerLink: "",
    panel: "bg-[#F2EFE8] text-black",
    panelHeading: "text-5xl leading-none text-black",
    panelText: "text-black/80",
    panelClose: "text-2xl leading-none text-molten transition hover:opacity-70",
    signupButton: "bg-molten text-black transition hover:bg-black hover:text-white",
    signupInput:
      "border border-black/30 bg-[#F2EFE8] text-black placeholder:text-black/50 focus:border-black",
    panelFooterLink: "underline underline-offset-4",
  },
};

/**
 * Vanity-style single-screen artist mini-site: the artist's photo
 * full-bleed as the whole page, transparent header (artist name as the
 * wordmark, five nav items top-right), Tour/Signup slide-in panels,
 * Shop/Listen/Watch linking out, and a thin legal footer bar.
 *
 * Settings contract (unchanged from the PR #26 build): the page reads
 * the artist's link-in-bio settings via getLinkBioSettings(). A null
 * row (or NULL link_order) means the default order; [] means no links.
 * Only links with a URL on file ever render — nothing is invented.
 * The stored theme values are unchanged; see THEME_CHROME above for
 * what they now govern.
 *
 * Nav mapping (fixed nav order: Shop, Tour, Listen, Watch, Signup —
 * link_order governs WHICH of Shop/Listen/Watch appear, not the nav
 * sequence):
 * - Shop: only when shopUrl exists, 'shop' is visible per settings,
 *   and the artist has not hidden the Shop tab.
 * - Listen: the latest matched release's listenLink() (release
 *   link_url, else spotify/apple/youtube) when a release matches —
 *   an upcoming release uses its first pre-save link instead — else
 *   the first visible artist streaming URL in link_order order
 *   (spotify → apple_music → amazon_music). Omitted when none exists
 *   or the artist hid the Listen tab. Release name-matching is used
 *   exactly as-is; a mismatch (e.g. a release credited to an old name)
 *   is a data issue, not fixed here.
 * - Watch: only when youtubeUrl exists, 'youtube' is visible, and the
 *   artist has not hidden the Watch tab.
 * - Tour / Signup: panels, not link keys — always shown unless the
 *   artist hid that tab in their tab-branding settings.
 * - Socials + website (instagram, tiktok, x, facebook, website):
 *   no longer rendered anywhere on the page — the footer bar holds
 *   only the legal items plus Cookie Settings. The homepage shows no
 *   social icons, and there is no store in this rebuild.
 *
 * Tab branding (the artist's, not Vanity's): the tabs' font, text
 * colour and which tabs show come from the artist's settings
 * (tab_font, tab_color, hidden_tabs). Defaults — Great Vibes script,
 * no brand colour, all five tabs — reproduce the Vanity look exactly.
 */
export default async function ArtistLinks({ params }: Props) {
  const { artist } = await params;
  const info = await getArtist(artist);

  if (!info) {
    // The artist's page address changed in /admin: send old links to the new page.
    const moved = await findMovedArtist(artist);
    if (moved) permanentRedirect(`/links/${moved.slug}`);
    notFound();
  }

  const [releases, settings] = await Promise.all([
    getReleases(),
    getLinkBioSettings(info.id),
  ]);

  // The artist's links, in the saved order (or the default order when
  // link_order is NULL), with keys hidden by the settings dropped —
  // then only links with a URL on file survive. An empty link_order
  // shows no links at all.
  const links = orderLinkBio(
    [
      { key: "spotify", label: "Spotify", href: info.spotifyUrl },
      { key: "apple_music", label: "Apple Music", href: info.appleMusicUrl },
      { key: "amazon_music", label: "Amazon Music", href: info.amazonMusicUrl },
      { key: "youtube", label: "YouTube", href: info.youtubeUrl },
      { key: "instagram", label: "Instagram", href: info.instagramUrl },
      { key: "tiktok", label: "TikTok", href: info.tiktokUrl },
      { key: "x", label: "X", href: info.xUrl },
      { key: "facebook", label: "Facebook", href: info.facebookUrl },
      { key: "shop", label: "Shop", href: info.shopUrl },
      { key: "website", label: "Website", href: info.websiteUrl },
    ] satisfies { key: LinkBioKey; label: string; href: string | null }[],
    settings?.linkOrder ?? null,
  ).filter(
    (l): l is { key: LinkBioKey; label: string; href: string } => !!l.href,
  );
  const byKey = new Map(links.map((l) => [l.key, l.href] as const));

  // Tab branding: the artist's font, brand colour and hidden tabs.
  // Defaults (no row, or a row from before the tab-branding migration)
  // are the Vanity look: Great Vibes script, no brand colour, all tabs.
  const tabFont: LinkBioTabFont = settings?.tabFont ?? "great-vibes";
  const tabColor: string | null = settings?.tabColor ?? null;
  const hiddenTabs: LinkBioTab[] = settings?.hiddenTabs ?? [];
  const isTabHidden = (tab: LinkBioTab) => hiddenTabs.includes(tab);

  const shopHref = isTabHidden("shop") ? null : (byKey.get("shop") ?? null);
  const watchHref = isTabHidden("watch") ? null : (byKey.get("youtube") ?? null);

  // Listen: latest matched release first, else the first visible
  // streaming URL in the saved link order. Hidden when the artist hid
  // the Listen tab, or when there is nothing to listen to.
  const featured = latestRelease(info, releases);
  const listenHref = isTabHidden("listen")
    ? null
    : (featured?.href ??
      links.find((l) =>
        ["spotify", "apple_music", "amazon_music"].includes(l.key),
      )?.href ??
      null);

  return (
    <LinksArtistHero
      name={info.name}
      image={info.image}
      imageOptimizable={isOptimizable(info.image)}
      chrome={THEME_CHROME[settings?.theme ?? "midnight"]}
      tabFont={tabFont}
      tabColor={tabColor}
      showTour={!isTabHidden("tour")}
      showSignup={!isTabHidden("signup")}
      shopHref={shopHref}
      listenHref={listenHref}
      watchHref={watchHref}
    />
  );
}
