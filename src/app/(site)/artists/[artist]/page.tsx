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
        <div className="relative aspect-[4/5] w-full sm:aspect-[16/9] lg:aspect-[21/9]">
          <SafeImage
            src={info.image}
            alt={info.name}
            fallbackTitle={info.name}
            fallbackSubtitle={info.genre || undefined}
            sizes="100vw"
            priority
            className="object-cover object-[50%_25%]"
          />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/20" />
          <div className="absolute inset-x-0 bottom-0 mx-auto w-full max-w-[1600px] px-5 pb-10 sm:px-10 sm:pb-14">
            {info.genre ? <p className="caps text-[12px] text-white sm:text-[13px]">{info.genre}</p> : null}
            <h1 className="display mt-3 break-words text-[18vw] text-white sm:text-[8rem] lg:text-[10rem]">
              <Tall>{info.name}</Tall>
            </h1>
            <div className="mt-7 flex flex-wrap gap-3">
              {upcoming && presaveLinks(upcoming)[0] ? (
                <a href={presaveLinks(upcoming)[0].href} target="_blank" rel="noopener noreferrer" className="caps inline-flex min-h-12 items-center bg-molten px-7 py-3.5 text-[13px] text-black transition hover:bg-white">
                  Pre-save {upcoming.title} ↗
                </a>
              ) : latest && listenLink(latest) ? (
                <a href={listenLink(latest)!} target="_blank" rel="noopener noreferrer" className="caps inline-flex min-h-12 items-center bg-molten px-7 py-3.5 text-[13px] text-black transition hover:bg-white">
                  Listen to {latest.title} ↗
                </a>
              ) : null}
              {info.youtubeUrl ? (
                <a href={info.youtubeUrl} target="_blank" rel="noopener noreferrer" className="caps inline-flex min-h-12 items-center border border-white px-7 py-3.5 text-[13px] text-white transition hover:bg-white hover:text-black">
                  Watch on YouTube ↗
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1600px] px-5 sm:px-10">
        {/* Bio + links */}
        <section className="grid gap-12 border-b border-white/10 py-16 lg:grid-cols-2 lg:gap-20 lg:py-24">
          <div>
            <h2 className="caps text-[12px] text-white/80">About {info.name}</h2>
            {info.bio ? (
              <p className="mt-5 max-w-xl text-xl leading-[1.6] text-white/85">{info.bio}</p>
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
                <h2 className="caps text-[12px] text-white/80">Listen</h2>
                <div className="mt-4">
                  <StreamButtons links={streamLinks} />
                </div>
              </div>
            )}
            {socialLinks.length > 0 && (
              <div>
                <h2 className="caps text-[12px] text-white/80">Follow</h2>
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
          <SectionHead eyebrow="Music" title="Releases" id="artist-releases" link={{ href: "/releases", label: "All releases" }} />
          {own.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
              {own.map((release) => (
                <ReleaseCard key={release.slug} release={release} showArtist={false} />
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
            <SectionHead eyebrow="The roster" title="More artists" id="more-artists" link={{ href: "/artists", label: "All artists" }} />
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
