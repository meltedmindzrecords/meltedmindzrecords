import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import { LinkIcon } from "@/components/Icons";
import { present } from "@/components/LinkButtons";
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
  type LinkBioTheme,
} from "@/lib/linkBio";
import { PUBLIC_SITE_URL } from "@/lib/site";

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

/** The button text for a link icon label. */
function displayText(label: string): string {
  return label === "Website" ? "Official Website" : label;
}

/**
 * The three looks a link page can have. Midnight is the PR #26 look,
 * exactly as built: black page, white text, first button solid molten,
 * the rest outlined. Molten is a molten-red page with black buttons and
 * text; bone is off-white (#F2EFE8) with black buttons and text.
 * The label and the artist pick between them in their editors; no row
 * (or a NULL theme) means midnight.
 */
type ThemeClasses = {
  page: string;
  heroFade: string;
  topLink: string;
  genre: string;
  coverBg: string;
  featured: string;
  eyebrow: string;
  featuredMeta: string;
  firstButton: string;
  restButton: string;
  soon: string;
  footer: string;
};

const THEME_CLASSES: Record<LinkBioTheme, ThemeClasses> = {
  midnight: {
    page: "min-h-screen bg-black text-white",
    heroFade: "absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-black",
    topLink: "caps text-[11px] tracking-[0.28em] text-white/80 transition hover:text-white",
    genre: "eyebrow mb-3 text-white/70",
    coverBg: "bg-zinc-900",
    featured:
      "mb-6 flex items-center gap-4 border border-white/15 bg-white/5 p-3 transition hover:border-white hover:bg-white/10",
    eyebrow: "eyebrow mb-1 block text-molten",
    featuredMeta: "mt-1.5 block text-xs text-white/60",
    firstButton:
      "caps flex w-full items-center gap-3 bg-molten px-5 py-4 text-[13px] text-black transition hover:-translate-y-0.5 hover:bg-white",
    restButton:
      "caps flex w-full items-center gap-3 border border-white/25 px-5 py-4 text-[13px] text-white transition hover:border-white hover:bg-white hover:text-black",
    soon: "py-6 text-center text-sm text-white/50",
    footer: "caps text-[11px] tracking-[0.28em] text-white/50 transition hover:text-white",
  },
  molten: {
    page: "min-h-screen bg-molten text-black",
    heroFade: "absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-[#ff3d2e]",
    topLink: "caps text-[11px] tracking-[0.28em] text-black/70 transition hover:text-black",
    genre: "eyebrow mb-3 text-black/70",
    coverBg: "bg-black/10",
    featured:
      "mb-6 flex items-center gap-4 border border-black/20 bg-black/5 p-3 transition hover:border-black hover:bg-black/10",
    eyebrow: "eyebrow mb-1 block text-black",
    featuredMeta: "mt-1.5 block text-xs text-black/60",
    firstButton:
      "caps flex w-full items-center gap-3 bg-black px-5 py-4 text-[13px] text-white transition hover:-translate-y-0.5 hover:bg-white hover:text-black",
    restButton:
      "caps flex w-full items-center gap-3 border border-black/40 px-5 py-4 text-[13px] text-black transition hover:border-black hover:bg-black hover:text-white",
    soon: "py-6 text-center text-sm text-black/60",
    footer: "caps text-[11px] tracking-[0.28em] text-black/50 transition hover:text-black",
  },
  bone: {
    page: "min-h-screen bg-[#F2EFE8] text-black",
    heroFade: "absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-[#F2EFE8]",
    topLink: "caps text-[11px] tracking-[0.28em] text-black/70 transition hover:text-black",
    genre: "eyebrow mb-3 text-black/70",
    coverBg: "bg-black/10",
    featured:
      "mb-6 flex items-center gap-4 border border-black/15 bg-black/5 p-3 transition hover:border-black hover:bg-black/10",
    eyebrow: "eyebrow mb-1 block text-molten",
    featuredMeta: "mt-1.5 block text-xs text-black/60",
    firstButton:
      "caps flex w-full items-center gap-3 bg-black px-5 py-4 text-[13px] text-white transition hover:-translate-y-0.5 hover:bg-white hover:text-black",
    restButton:
      "caps flex w-full items-center gap-3 border border-black/40 px-5 py-4 text-[13px] text-black transition hover:border-black hover:bg-black hover:text-white",
    soon: "py-6 text-center text-sm text-black/50",
    footer: "caps text-[11px] tracking-[0.28em] text-black/50 transition hover:text-black",
  },
};

/**
 * Major-label link page: full-bleed artist photo as the hero, the name
 * in huge display type, the latest release featured with its cover, then
 * big full-width link buttons. Dark and minimal — no bio, no stats, no
 * pills. Only links the artist actually has are shown; nothing is ever
 * invented. There is no tour link field on the artist record, so no tour
 * button renders. The label or the artist can change which links show, in
 * what order, and which of the three looks the page uses, from their
 * link-in-bio settings; with no settings saved, the page is exactly this
 * default.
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

  const featured = latestRelease(info, releases);
  const theme = THEME_CLASSES[settings?.theme ?? "midnight"];

  // Curated order: listen, watch, follow, shop, website — unless the
  // label or the artist saved their own order (and which links to show)
  // in the link-in-bio settings. No row, or link_order NULL, is this
  // default exactly. An empty link_order shows no links at all.
  const links = present(
    orderLinkBio(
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
    ),
  );

  return (
    <div className={theme.page}>
      {/* Hero: the artist's photo full-bleed, the name huge over it. */}
      <header className="relative h-[62svh] min-h-[420px] w-full overflow-hidden">
        <Image
          src={info.image}
          alt={info.name}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[50%_25%]"
          unoptimized={!isOptimizable(info.image)}
        />
        <div
          className={theme.heroFade}
          aria-hidden="true"
        />
        <p className="absolute inset-x-0 top-5 text-center">
          <Link
            href={PUBLIC_SITE_URL}
            className={theme.topLink}
          >
            Melted Mindz Records
          </Link>
        </p>
        <div className="absolute inset-x-0 bottom-0 px-5 pb-7">
          {info.genre ? (
            <p className={theme.genre}>{info.genre}</p>
          ) : null}
          <h1 className="display text-[13vw] leading-[0.86] sm:text-7xl md:text-8xl">
            {info.name}
          </h1>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-5 pb-16 pt-8">
        {/* Latest release, featured with its cover. */}
        {featured ? (
          <a
            href={featured.href}
            target="_blank"
            rel="noopener noreferrer"
            className={theme.featured}
          >
            <span className={`relative block h-20 w-20 shrink-0 overflow-hidden ${theme.coverBg}`}>
              <Image
                src={featured.release.cover}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
                unoptimized={!isOptimizable(featured.release.cover)}
              />
            </span>
            <span className="min-w-0">
              <span className={theme.eyebrow}>Latest release</span>
              <span className="display block truncate text-xl leading-none">
                {featured.release.title}
              </span>
              <span className={theme.featuredMeta}>
                {featured.release.type} · {featured.cta}
              </span>
            </span>
          </a>
        ) : null}

        {/* Big full-width link buttons. The first is solid molten, the
            rest outlined — the same treatment as the site's stream buttons. */}
        {links.length > 0 ? (
          <div className="flex flex-col gap-3">
            {links.map(({ label, href }, i) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${info.name} on ${label}`}
                className={i === 0 ? theme.firstButton : theme.restButton}
              >
                <LinkIcon label={label} className="text-lg" />
                {displayText(label)}
              </a>
            ))}
          </div>
        ) : featured ? null : (
          <p className={theme.soon}>Links coming soon.</p>
        )}
      </main>

      <footer className="pb-10 text-center">
        <Link
          href={PUBLIC_SITE_URL}
          className={theme.footer}
        >
          Melted Mindz Records
        </Link>
      </footer>
    </div>
  );
}
