import type { Metadata } from "next";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";

import ArtistCard from "@/components/ArtistCard";
import Countdown from "@/components/Countdown";
import ReleaseCard from "@/components/ReleaseCard";
import Reveal from "@/components/Reveal";
import SectionHead from "@/components/SectionHead";
import { SocialIcons, present } from "@/components/LinkButtons";
import {
  findMovedArtist,
  getArtist,
  getArtists,
  getReleases,
  outReleases,
  upcomingReleases,
  isUpcoming,
  presaveLinks,
  streamLinks,
  isOptimizable,
  releasesFor,
} from "@/lib/content";
import Tall from "@/components/Tall";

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
    openGraph: { images: [info.image] },
  };
}

export default async function ArtistProfile({ params }: Props) {
  const { artist } = await params;
  const [info, artists, releases] = await Promise.all([
    getArtist(artist),
    getArtists(),
    getReleases(),
  ]);

  if (!info) {
    // The artist's page address changed in /admin: send old links to the new page.
    const moved = await findMovedArtist(artist);
    if (moved) permanentRedirect(`/artists/${moved.slug}`);
    notFound();
  }

  // Streaming + social links share one row of small round icons; empty links are hidden.
  const links = [
    { label: "Spotify", href: info.spotifyUrl },
    { label: "Apple Music", href: info.appleMusicUrl },
    { label: "YouTube", href: info.youtubeUrl },
    { label: "Instagram", href: info.instagramUrl },
    { label: "TikTok", href: info.tiktokUrl },
  ];
  const hasLinks = present(links).length > 0;
  // Out first (newest first), then anything still coming soon (soonest first).
  const now = Date.now();
  const mine = releasesFor(info, releases);
  const soon = upcomingReleases(mine, now);
  const theirReleases = soon.length > 0 ? [...outReleases(mine, now), ...soon] : mine;
  const others = artists.filter((a) => a.slug !== info.slug);

  return (
    <>
      {/* HERO: large artist photo, then the name in huge type below it with the
          listen/follow links right underneath — Atlantic's artist-page shape. */}
      <section className="mx-auto max-w-[1600px] px-5 pt-28 sm:px-10 sm:pt-36">
        <div className="relative aspect-[4/3] overflow-hidden bg-zinc-900 sm:aspect-[16/9]">
          <Image
            src={info.image}
            alt={info.name}
            fill
            priority
            sizes="100vw"
            className="object-cover object-[50%_20%]"
            unoptimized={!isOptimizable(info.image)}
          />
        </div>
        <div className="mt-8 sm:mt-10">
          <p className="rise caps text-[12px] text-molten sm:text-[13px]">Melted Mindz Records</p>
          <h1 className="display mt-3 break-words text-[18vw] sm:text-[10rem] lg:text-[12rem]">
            <span className="rise block" style={{ ["--d" as string]: "120ms" }}>
              <Tall>{info.name}</Tall>
            </span>
          </h1>
          {info.genre && (
            <p
              className="rise caps mt-5 text-[12px] text-white/70 sm:text-[13px]"
              style={{ ["--d" as string]: "260ms" }}
            >
              {info.genre}
            </p>
          )}
          {hasLinks && (
            <div className="mt-7">
              <SocialIcons links={links} labelPrefix={info.name} />
            </div>
          )}
        </div>
      </section>

      {/* ABOUT */}
      {info.bio && (
        <section className="mx-auto max-w-[1600px] px-5 py-20 sm:px-10 lg:py-24">
          <Reveal>
            <p className="caps text-[13px] text-molten">About</p>
            <p className="mt-6 max-w-3xl text-[22px] font-medium leading-[1.45] text-white/90 sm:text-3xl">
              {info.bio}
            </p>
          </Reveal>
        </section>
      )}

      {/* MUSIC: the artist's releases as a clean cover grid (Atlantic's
          straightforward discography), with countdowns for upcoming ones. */}
      {theirReleases.length > 0 && (
        <section aria-labelledby="music-title" className="border-t border-white/15">
          <div className="mx-auto max-w-[1600px] px-5 py-20 sm:px-10 lg:py-24">
            <SectionHead eyebrow={theirReleases.length === 1 ? "Latest release" : "Music"} title="Music" id="music-title" />
            <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {theirReleases.map((r, i) => (
                <Reveal key={r.slug} delay={(i % 4) * 90}>
                  <ReleaseCard
                    release={r}
                    showArtist={false}
                    {...(isUpcoming(r, now) && r.releaseAt
                      ? {
                          href: presaveLinks(r)[0]?.href ?? r.link,
                          below: (
                            <Countdown
                              to={r.releaseAt}
                              serverNow={now}
                              size="sm"
                              className="mt-4"
                              before={presaveLinks(r)}
                              after={streamLinks(r)}
                              name={r.title}
                            />
                          ),
                        }
                      : {})}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* MORE ARTISTS: the roster grid, like Atlantic's below each artist. */}
      {others.length > 0 && (
        <section className="border-t border-white/15">
          <div className="mx-auto max-w-[1600px] px-5 py-20 sm:px-10 lg:py-24">
            <SectionHead eyebrow="The roster" title="More artists" link={{ href: "/artists", label: "View all" }} />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
              {others.slice(0, 8).map((a, i) => (
                <Reveal key={a.slug} delay={(i % 4) * 90}>
                  <ArtistCard
                    artist={a}
                    compact
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
