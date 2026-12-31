import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import ArtistCard from "@/components/ArtistCard";
import { LinkIcon } from "@/components/Icons";
import { present, StreamButtons } from "@/components/LinkButtons";
import MailingListForm from "@/components/MailingListForm";
import ReleaseCard from "@/components/ReleaseCard";
import SafeImage from "@/components/SafeImage";
import SectionHead from "@/components/SectionHead";
import Tall from "@/components/Tall";
import { catalogueCodes, usableImage } from "@/lib/catalogue";
import { SHOP_URL } from "@/lib/site";
import {
  findMovedArtist,
  getArtist,
  getArtists,
  getReleases,
  isUpcoming,
  listenLink,
  outReleases,
  presaveLinks,
  releasesFor,
} from "@/lib/content";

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
    title: info.name,
    description: info.bio || `${info.name} on Melted Mindz Records.`,
    alternates: { canonical: `/artists/${info.slug}` },
    openGraph: {
      title: `${info.name} | Melted Mindz Records`,
      description: info.bio || `${info.name} on Melted Mindz Records.`,
      images: [info.image],
      type: "profile",
    },
    twitter: { card: "summary_large_image", images: [info.image] },
  };
}

/**
 * Complete artist page from the fields the CMS actually holds: full-width
 * press photo, genre, biography, labelled streaming and social buttons,
 * latest release, discography, artist shop (only when set) and the clearly
 * labelled label shop. Missing fields are omitted, never invented.
 */
export default async function ArtistProfile({ params }: Props) {
  const { artist } = await params;
  const [info, artists, releases] = await Promise.all([getArtist(artist), getArtists(), getReleases()]);

  if (!info) {
    const moved = await findMovedArtist(artist);
    if (moved) permanentRedirect(`/artists/${moved.slug}`);
    notFound();
  }

  const own = releasesFor(info, releases);
  const codes = catalogueCodes(releases);
  const latest = outReleases(own)[0] ?? own[0] ?? null;
  const upcoming = own.find((r) => isUpcoming(r)) ?? null;
  const streamLinks = present([
    { label: "Spotify", href: info.spotifyUrl },
    { label: "Apple Music", href: info.appleMusicUrl },
    { label: "YouTube", href: info.youtubeUrl },
    { label: "Amazon Music", href: info.amazonMusicUrl },
  ]);
  const socialLinks = present([
    { label: "Instagram", href: info.instagramUrl },
    { label: "TikTok", href: info.tiktokUrl },
    { label: "Facebook", href: info.facebookUrl },
    { label: "X", href: info.xUrl },
    { label: "Website", href: info.websiteUrl },
  ]);
  const others = artists.filter((a) => a.slug !== info.slug && a.isLegacy === info.isLegacy).slice(0, 5);

  return (
    <div className="pb-24">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="relative aspect-[4/5] max-h-[92svh] w-full sm:aspect-[16/9] lg:aspect-[21/9]">
          <SafeImage
            src={usableImage(info.image) ? info.image : null}
            alt={info.name}
            fallbackTitle={info.name}
            fallbackSubtitle={info.genre || undefined}
            sizes="100vw"
            priority
            className="tile-grade object-cover object-[50%_25%]"
          />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/20" />
          <div className="shell absolute inset-x-0 bottom-0 pb-10 sm:pb-14">
            {info.genre ? <p className="mono inline-flex items-center gap-2.5 border border-white/40 bg-black/45 px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-white backdrop-blur-sm"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-molten" />{info.genre}</p> : null}
            <h1 className="display type-page mt-4 break-words text-white [text-shadow:0_4px_40px_rgba(0,0,0,0.55)]">
              <Tall>{info.name}</Tall>
            </h1>
            <div className="mt-7 flex flex-wrap gap-3">
              {upcoming && presaveLinks(upcoming)[0] ? (
                <a href={presaveLinks(upcoming)[0].href} target="_blank" rel="noopener noreferrer" className="caps btn-hot">
                  Pre-save {upcoming.title} ↗
                </a>
              ) : latest && listenLink(latest) ? (
                <a href={listenLink(latest)!} target="_blank" rel="noopener noreferrer" className="caps btn-hot">
                  Listen to {latest.title} ↗
                </a>
              ) : null}
              {info.youtubeUrl ? (
                <a href={info.youtubeUrl} target="_blank" rel="noopener noreferrer" className="caps btn-line">
                  Watch on YouTube ↗
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <div className="shell">
        {latest ? (
          <div className="flex flex-wrap items-center gap-5 border-b border-white/10 py-8 sm:gap-7">
            <Link href={`/releases/${latest.slug}`} className="card-lift group relative block aspect-square w-20 shrink-0 overflow-hidden ring-1 ring-white/15 sm:w-24" aria-label={`${latest.title} — release details`}>
              <SafeImage src={latest.cover} alt={`${latest.title} cover art`} fallbackTitle={latest.title} fallbackSubtitle={info.name} sizes="96px" className="card-img object-cover transition duration-700 group-hover:scale-[1.05]" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="mono flex flex-wrap items-center gap-2.5 text-[11px] uppercase tracking-[0.16em] text-white/70">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-molten" />
                {upcoming && latest.slug === upcoming.slug ? "Coming soon" : "Latest release"}
                {latest.releaseDate ? ` · ${latest.releaseDate}` : ""}
                {codes.get(latest.slug) ? <span className="text-molten">{codes.get(latest.slug)}</span> : null}
              </p>
              <p className="display type-card mt-2 break-words text-white"><Tall>{latest.title}</Tall></p>
            </div>
            {listenLink(latest) ? (
              <a href={listenLink(latest)!} target="_blank" rel="noopener noreferrer" className="caps btn-line">
                Listen <span aria-hidden="true">↗</span>
              </a>
            ) : (
              <Link href={`/releases/${latest.slug}`} className="caps btn-line">Release details</Link>
            )}
          </div>
        ) : null}
        {/* Bio + links */}
        <section className="grid gap-12 border-b border-white/10 py-16 lg:grid-cols-2 lg:gap-20 lg:py-24">
          <div>
            <h2 className="mono text-[11px] uppercase tracking-[0.18em] text-white/75">About {info.name}</h2>
            {info.bio ? (
              <p className="lede mt-5 max-w-xl text-white/85">{info.bio}</p>
            ) : (
              <p className="mt-5 max-w-xl text-lg leading-8 text-white/70">
                {info.name} is on the Melted Mindz Records roster
                {info.genre ? `, working in ${info.genre}` : ""}. New music and announcements
                will appear here as they are released.
              </p>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              {info.shopUrl ? (
                <a href={info.shopUrl} target="_blank" rel="noopener noreferrer" className="caps inline-flex min-h-11 items-center gap-2 bg-white px-6 py-3 text-[12px] text-black transition hover:bg-molten">
                  <LinkIcon label="Shop" /> {info.name} shop ↗
                </a>
              ) : null}
              <a href={SHOP_URL} className="caps inline-flex min-h-11 items-center border border-white px-6 py-3 text-[12px] text-white transition hover:bg-white hover:text-black">
                Melted Mindz Shop →
              </a>
            </div>
          </div>
          <div className="space-y-10">
            {streamLinks.length > 0 && (
              <div>
                <h2 className="mono text-[11px] uppercase tracking-[0.18em] text-white/75">Listen</h2>
                <div className="mt-4">
                  <StreamButtons links={streamLinks} />
                </div>
              </div>
            )}
            {socialLinks.length > 0 && (
              <div>
                <h2 className="mono text-[11px] uppercase tracking-[0.18em] text-white/75">Follow</h2>
                <div className="mt-4 flex flex-wrap gap-3">
                  {socialLinks.map(({ label, href }) => (
                    <a
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="caps inline-flex min-h-11 items-center gap-2.5 border border-white/50 px-5 py-3 text-[12px] text-white transition hover:bg-white hover:text-black"
                    >
                      <LinkIcon label={label} className="text-base" /> {label} ↗
                    </a>
                  ))}
                </div>
              </div>
            )}
            {streamLinks.length === 0 && socialLinks.length === 0 && (
              <p className="text-white/70">
                Streaming and social links for {info.name} will be added here once they are
                confirmed in the label CMS.
              </p>
            )}
          </div>
        </section>

        {/* Discography */}
        <section aria-labelledby="artist-releases" className="py-16 lg:py-24">
          <SectionHead index="01" eyebrow="Music" title="Releases" id="artist-releases" link={{ href: "/releases", label: "All releases" }} />
          {own.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
              {own.map((release) => (
                <ReleaseCard key={release.slug} release={release} code={codes.get(release.slug) ?? null} showArtist={false} />
              ))}
            </div>
          ) : (
            <div className="border border-white/15 px-6 py-14 text-center">
              <p className="text-lg text-white/80">No releases are listed for {info.name} yet.</p>
              <Link href="/releases" className="caps mt-6 inline-flex min-h-11 items-center bg-white px-6 py-3 text-[12px] text-black transition hover:bg-molten">
                Browse label releases
              </Link>
            </div>
          )}
        </section>

        {/* Mailing list: the one form on this page; the footer form is suppressed here. */}
        <section className="border-y border-white/10 py-14">
          <MailingListForm
            title={`Get ${info.name} news first`}
            variant="plain"
            consentArtistName={info.name}
          />
        </section>

        {others.length > 0 && (
          <section aria-labelledby="more-artists" className="pt-16 lg:pt-24">
            <SectionHead index="02" eyebrow="The roster" title="More artists" id="more-artists" link={{ href: "/artists", label: "All artists" }} />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              {others.map((other) => (
                <ArtistCard key={other.slug} artist={other} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
