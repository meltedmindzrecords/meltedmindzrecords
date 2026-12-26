import Image from "next/image";
import Link from "next/link";

import HeroVideo from "@/components/HeroVideo";
import Marquee from "@/components/Marquee";
import Reveal from "@/components/Reveal";
import SectionHead from "@/components/SectionHead";
import MerchSection from "@/components/MerchSection";
import ArtistCard from "@/components/ArtistCard";
import ReleaseCard from "@/components/ReleaseCard";
import SafeImage from "@/components/SafeImage";
import { SHOP_URL } from "@/lib/site";
import VinylCover from "@/components/VinylCover";
import { SocialIcons, StreamButtons } from "@/components/LinkButtons";
import {
  artistFor,
  cleanCopy,
  getArtists,
  getNews,
  getReleases,
  isOptimizable,
  listenLink,
  pickFeatured,
  releasesFor,
} from "@/lib/content";
import { getSettings } from "@/lib/settings";
import Tall from "@/components/Tall";
import Countdown from "@/components/Countdown";
import { isUpcoming, outReleases, presaveLinks, streamLinks, upcomingReleases } from "@/lib/content";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

const hot =
  "caps inline-flex items-center gap-2 bg-molten px-8 py-4 text-[14px] text-black transition hover:-translate-y-0.5 hover:bg-white";
const line =
  "caps inline-flex items-center gap-2 border border-white px-8 py-4 text-[14px] text-white transition hover:-translate-y-0.5 hover:bg-white hover:text-black";

export default async function Home() {
  const [artists, settings, news] = await Promise.all([getArtists(), getSettings(), getNews()]);
  const releases = await getReleases(settings.releases_order === "manual" ? "manual" : "date");
  const s = settings;
  const featured = pickFeatured(releases, s.featured_release);
  const featuredArtist = featured ? artistFor(featured, artists) : null;
  const featuredListen = featured ? listenLink(featured) : null;
  const roster = [...artists].sort((a, b) => a.name.localeCompare(b.name));

  // Home shows ONE release: the featured one (newest first). The full catalog lives on /releases.
  const lead = featured;
  const leadArtist = lead ? artistFor(lead, artists) : null;

  // Coming soon: the next release whose date is still ahead (not the one
  // already in "Latest release", if he featured an upcoming one himself).
  const now = Date.now();
  const leadUpcoming = lead ? isUpcoming(lead, now) : false;
  const featuredUpcoming = featured ? isUpcoming(featured, now) : false;
  const upcoming = upcomingReleases(releases, now).filter((r) => !(lead && r.slug === lead.slug));
  const next = upcoming[0] ?? null;
  const nextArtist = next ? artistFor(next, artists) : null;

  // Spotlight: the artist picked in /admin/homepage, else the artist behind the
  // featured release, else the first artist in the CMS order. Legacy
  // artists never take the spotlight — the pool is the current roster only.
  const currentArtists = artists.filter((a) => !a.isLegacy);
  const picked = s.spotlight_artist !== "auto" ? currentArtists.find((a) => a.slug === s.spotlight_artist) : undefined;
  const spotFeaturedArtist = featured ? artistFor(featured, currentArtists) : null;
  const spot = picked ?? spotFeaturedArtist ?? currentArtists[0] ?? null;
  const spotReleases = spot ? releasesFor(spot, releases) : [];
  const spotLinks = spot
    ? [
        { label: "Spotify", href: spot.spotifyUrl },
        { label: "Apple Music", href: spot.appleMusicUrl },
        { label: "YouTube", href: spot.youtubeUrl },
        { label: "Instagram", href: spot.instagramUrl },
        { label: "TikTok", href: spot.tiktokUrl },
      ]
    : [];

  // Ticker: every artist name and every release title, straight from the CMS.
  const ticker = [...roster.map((a) => a.name), ...releases.map((r) => r.title)];

  let n = 0;
  const idx = () => String(++n).padStart(2, "0");

  return (
    <>
      {/* HERO: the crowd video, the newest release in huge type */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden bg-black">
        <HeroVideo
          src={s.hero_video}
          poster={s.hero_poster}
          posterImage={featured?.cover ?? featuredArtist?.image ?? null}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/30" />
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_10%,rgba(255,61,46,0.35),transparent_55%)]" />

        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-5 pb-24 pt-28 sm:px-10 sm:pb-24">
          {featured ? (
            <div className="grid items-end gap-10 lg:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <p className="rise caps flex items-center gap-3 text-[12px] text-white sm:text-[13px]">
                  <span className="pulse-dot inline-block h-2.5 w-2.5 rounded-full bg-molten" aria-hidden="true" />
                  {s.hero_eyebrow || (
                    <>
                      {featuredUpcoming ? "Coming soon" : "Out now"} · {featured.type || "Release"}
                      {featured.releaseDate ? ` · ${featured.releaseDate}` : ""}
                    </>
                  )}
                </p>
                <h1 className="display mt-5 overflow-hidden pb-[0.04em] text-[21vw] sm:text-[14vw] lg:text-[12.5rem]">
                  <span className="rise block" style={{ ["--d" as string]: "120ms" }}>
                    <Tall>{s.hero_headline || featured.title}</Tall>
                  </span>
                </h1>
                <p className="rise caps mt-5 text-[18px] text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.9)] sm:text-[24px]" style={{ ["--d" as string]: "260ms" }}>
                  <Tall>{s.hero_subtext || featured.artist}</Tall>
                </p>
                <div className="rise mt-9 flex flex-wrap gap-3" style={{ ["--d" as string]: "380ms" }}>
                  {featuredUpcoming && presaveLinks(featured)[0] ? (
                    <a href={presaveLinks(featured)[0].href} target="_blank" rel="noopener noreferrer" className={hot}>
                      Pre-save <span aria-hidden="true">↗</span>
                    </a>
                  ) : (
                    featuredListen && (
                      <a href={featuredListen} target="_blank" rel="noopener noreferrer" className={hot}>
                        Listen now <span aria-hidden="true">↗</span>
                      </a>
                    )
                  )}
                  {featured.youtubeUrl && (
                    <a href={featured.youtubeUrl} target="_blank" rel="noopener noreferrer" className={line}>
                      Watch <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  {featuredArtist && (
                    <Link href={`/artists/${featuredArtist.slug}`} className={line}>
                      View artist
                    </Link>
                  )}
                  <a href={SHOP_URL} className={line}>
                    Shop
                  </a>
                </div>
              </div>

              {/* Cover art floating in the corner on big screens */}
              <div className="rise hidden w-[300px] lg:block xl:w-[340px]" style={{ ["--d" as string]: "500ms" }}>
                <div className="relative aspect-square rotate-3 overflow-hidden shadow-[0_40px_90px_rgba(0,0,0,0.75)] ring-1 ring-white/10 transition duration-500 hover:rotate-0">
                  <SafeImage
                    src={featured.cover}
                    alt={`${featured.title} cover art`}
                    fallbackTitle={featured.title}
                    fallbackSubtitle={featured.artist}
                    sizes="340px"
                    priority
                  />
                </div>
              </div>
            </div>
          ) : (
            <h1 className="display text-[20vw] lg:text-[13rem]">
              <span className="rise block">Melted Mindz</span>
              <span className="rise block text-melt" style={{ ["--d" as string]: "150ms" }}>
                Records
              </span>
            </h1>
          )}
        </div>
      </section>

      {/* TICKER: artists and releases */}
      {s.show_ticker && <Marquee items={ticker} label="Artists and releases" />}

      {/* COMING SOON: the next release that is not out yet, with a live countdown */}
      {next && next.releaseAt && (
        <section aria-labelledby="soon-title" className="relative overflow-x-clip border-b border-white/10">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_30%,rgba(255,61,46,0.22),transparent_60%)]" />
          <div className="relative mx-auto max-w-[1600px] px-5 py-24 sm:px-10 lg:py-32">
            <SectionHead
              index={idx()}
              eyebrow="Coming soon"
              title="Countdown"
              id="soon-title"
              link={upcoming.length > 1 ? { href: "/releases", label: `${upcoming.length - 1} more coming` } : undefined}
            />
            <div className="grid items-center gap-8 sm:gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
              <Reveal>
                <div className="relative aspect-square w-[68%] max-w-[520px] overflow-hidden sm:w-full lg:mx-auto bg-zinc-900 shadow-[0_30px_80px_rgba(0,0,0,0.7)] ring-1 ring-white/10">
                  <SafeImage
                    src={next.cover}
                    alt={`${next.title} cover art`}
                    fallbackTitle={next.title}
                    fallbackSubtitle={next.artist}
                    sizes="(max-width: 1024px) 90vw, 520px"
                  />
                </div>
              </Reveal>
              <Reveal delay={120} className="min-w-0">
                <p className="caps flex items-center gap-3 text-[12px] text-white/70">
                  <span className="pulse-dot inline-block h-2.5 w-2.5 rounded-full bg-molten" aria-hidden="true" />
                  {[next.type, next.releaseDate].filter(Boolean).join(" · ")}
                </p>
                <h3 className="display mt-3 break-words text-[3.6rem] sm:text-[6rem] lg:text-[7rem]"><Tall>{next.title}</Tall></h3>
                <p className="caps mt-3 text-[17px] text-white">
                  {nextArtist ? (
                    <Link href={`/artists/${nextArtist.slug}`} className="wipe pb-0.5">
                      <Tall>{next.artist}</Tall>
                    </Link>
                  ) : (
                    <Tall>{next.artist}</Tall>
                  )}
                </p>
                <Countdown
                  to={next.releaseAt}
                  serverNow={now}
                  className="mt-7 max-w-[640px]"
                  before={presaveLinks(next)}
                  after={streamLinks(next)}
                  name={next.title}
                />
              </Reveal>
            </div>
          </div>
        </section>
      )}

      {/* LATEST RELEASES */}
      {s.show_latest && lead && !leadUpcoming && (
        <section aria-labelledby="latest-title" className="overflow-x-clip">
          <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-10 lg:py-36">
            <SectionHead
              index={idx()}
              eyebrow={leadUpcoming ? "Coming soon" : "Latest release"}
              title="New music"
              id="latest-title"
              link={{ href: "/releases", label: "All releases" }}
            />

            <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-20">
              <Reveal className="group">
                <VinylCover release={lead} sizes="(max-width: 1024px) 78vw, 45vw" />
              </Reveal>

              <Reveal delay={120}>
                <p className="caps text-[12px] text-white/70">
                  {[lead.type, lead.releaseDate].filter(Boolean).join(" · ")}
                </p>
                <h3 className="display mt-3 text-[4.6rem] sm:text-[6.5rem] lg:text-[8rem]"><Tall>{lead.title}</Tall></h3>
                <p className="caps mt-3 text-[17px] text-white">
                  {leadArtist ? (
                    <Link href={`/artists/${leadArtist.slug}`} className="wipe pb-0.5">
                      <Tall>{lead.artist}</Tall>
                    </Link>
                  ) : (
                    <Tall>{lead.artist}</Tall>
                  )}
                </p>
                {lead.shortDescription && (
                  <p className="mt-7 max-w-lg text-[17px] leading-8 text-white/75">{lead.shortDescription}</p>
                )}
                {leadUpcoming && lead.releaseAt ? (
                  <Countdown
                    to={lead.releaseAt}
                    serverNow={now}
                    className="mt-8 max-w-[640px]"
                    before={presaveLinks(lead)}
                    after={streamLinks(lead)}
                    name={lead.title}
                  />
                ) : (
                <div className="mt-9">
                  <StreamButtons
                    links={[
                      { label: "Listen now", href: lead.link },
                      { label: "Spotify", href: lead.spotifyUrl },
                      { label: "Apple Music", href: lead.appleMusicUrl },
                      { label: "YouTube", href: lead.youtubeUrl },
                    ]}
                  />
                </div>
                )}
                <Link
                  href="/releases"
                  className="caps group mt-9 inline-flex items-center gap-2 text-[13px] text-white/75 hover:text-white"
                >
                  <span className="wipe pb-1">See all releases</span>
                  <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
                </Link>
              </Reveal>
            </div>

          </div>
        </section>
      )}

      {/* OFFICIAL MERCHANDISE */}
      <MerchSection index={idx()} />

      {/* ARTIST SPOTLIGHT */}
      {s.show_spotlight && spot && (
        <section aria-labelledby="spotlight-title" className="relative overflow-hidden border-y border-white/10 bg-[#0d0504]">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_40%,rgba(255,61,46,0.28),transparent_60%)]" />
          <div className="relative mx-auto max-w-[1600px] px-5 py-24 sm:px-10 lg:py-36">
            <SectionHead index={idx()} eyebrow="Artist spotlight" title="Spotlight" id="spotlight-title" />
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
              <Reveal color>
                <Link
                  href={`/artists/${spot.slug}`}
                  className="group relative block aspect-[4/5] overflow-hidden bg-zinc-900"
                >
                  <SafeImage
                    src={spot.image}
                    alt={spot.name}
                    fallbackTitle={spot.name}
                    fallbackSubtitle={spot.genre || undefined}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover object-[50%_25%] transition duration-700 group-hover:scale-[1.04]"
                  />
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 origin-left scale-x-0 bg-molten transition-transform duration-500 group-hover:scale-x-100" />
                </Link>
              </Reveal>
              <Reveal delay={120} className="min-w-0">
                {spot.genre && <p className="caps text-[12px] text-white/70 sm:text-[13px]">{spot.genre}</p>}
                <h3 className="display mt-3 break-words text-[17vw] sm:text-[8rem] lg:text-[9.5rem]">
                  <Tall>{spot.name}</Tall>
                </h3>
                {spot.bio && (
                  <p className="mt-7 max-w-xl text-[19px] leading-[1.6] text-white/80 sm:text-[21px]">{spot.bio}</p>
                )}
                {spotReleases.length > 0 && (
                  <p className="caps mt-7 text-[13px] text-white/70">
                    Latest: <span className="font-semibold text-white">{(outReleases(spotReleases, now)[0] ?? spotReleases[0]).title}</span>
                  </p>
                )}
                <div className="mt-8 flex flex-wrap items-center gap-6">
                  <Link href={`/artists/${spot.slug}`} className={hot}>
                    {"Meet "}{spot.name} <span aria-hidden="true">→</span>
                  </Link>
                  <SocialIcons links={spotLinks} size="sm" labelPrefix={spot.name} />
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      )}

      {/* LATEST RELEASES STRIP */}
      {outReleases(releases, now).length > 0 && (
        <section aria-labelledby="latest-releases-title" className="border-t border-white/10">
          <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-10 lg:py-32">
            <SectionHead index={idx()} eyebrow="The catalogue" title="Latest releases" id="latest-releases-title" link={{ href: "/releases", label: "All releases" }} />
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
              {outReleases(releases, now).slice(0, 4).map((release) => (
                <ReleaseCard key={release.slug} release={release} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ARTISTS: the roster itself, not an empty heading */}
      {s.show_all_artists && currentArtists.length > 0 && (
        <section aria-labelledby="our-artists-title" className="border-t border-white/10">
          <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-10 lg:py-32">
            <SectionHead index={idx()} eyebrow="The roster" title="Our artists" id="our-artists-title" link={{ href: "/artists", label: "See all artists" }} />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              {[...currentArtists].sort((a, b) => a.name.localeCompare(b.name)).slice(0, 10).map((artist) => {
                const own = releasesFor(artist, releases);
                const latest = outReleases(own, now)[0] ?? own[0];
                return <ArtistCard key={artist.slug} artist={artist} latestRelease={latest?.title} />;
              })}
            </div>
          </div>
        </section>
      )}

      {/* NEWS */}
      {news.length > 0 && (
        <section aria-labelledby="home-news-title" className="border-t border-white/10">
          <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-10 lg:py-32">
            <SectionHead index={idx()} eyebrow="Announcements" title="News" id="home-news-title" link={{ href: "/news", label: "All news" }} />
            <div className="grid gap-6 md:grid-cols-3">
              {news.slice(0, 3).map((item) => (
                <article key={item.slug} className="flex flex-col overflow-hidden border border-white/15">
                  <div className="relative aspect-[16/10] bg-zinc-900">
                    <SafeImage src={item.image} alt="" fallbackTitle={item.title} fallbackSubtitle={`${item.category} · ${item.date}`} sizes="(max-width: 768px) 100vw, 33vw" />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="caps text-[11px] text-white/75">{item.category} · {item.date}</p>
                    <h3 className="mt-4 text-2xl font-semibold leading-snug">{item.title}</h3>
                    {item.description && <p className="mt-3 line-clamp-3 flex-1 text-[15px] leading-7 text-white/70">{item.description}</p>}
                    {item.link && (
                      <a href={item.link} target="_blank" rel="noopener noreferrer" className="caps mt-6 inline-flex min-h-11 w-fit items-center border border-white/60 px-5 py-3 text-[11px] text-white transition hover:bg-white hover:text-black">
                        Read the story ↗
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* THE LABEL */}
      {s.show_label && (
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(255,61,46,0.3),transparent_60%)]" />
        <div className="relative mx-auto max-w-[1600px] px-5 py-28 text-center sm:px-10 lg:py-40">
          <Reveal>
            <p className="caps text-[13px] text-white/85">{s.label_eyebrow}</p>
            <p className="display mx-auto mt-6 max-w-5xl text-[2.9rem] sm:text-[4.6rem] lg:text-[6.2rem]">
              {cleanCopy(s.label_text)}
              {s.tagline && (
                <>
                  {" "}
                  <span className="text-white underline decoration-molten decoration-4 underline-offset-8">{cleanCopy(s.tagline)}</span>
                </>
              )}
            </p>
          </Reveal>
          <Reveal delay={150} className="mt-12 flex flex-wrap justify-center gap-3">
            <a href={s.demo_url} target="_blank" rel="noopener noreferrer" className={hot}>
              Get signed <span aria-hidden="true">↗</span>
            </a>
            <Link href="/about" className={line}>
              About MMR
            </Link>
          </Reveal>
        </div>
      </section>
      )}
    </>
  );
}
