import Link from "next/link";

import CampaignRotator, { type Campaign } from "@/components/CampaignRotator";
import Countdown from "@/components/Countdown";
import HeatGlow from "@/components/HeatGlow";
import HeroVideo from "@/components/HeroVideo";
import RosterWall, { type WallArtist } from "@/components/RosterWall";
import SafeImage from "@/components/SafeImage";
import SectionHead from "@/components/SectionHead";
import Tall from "@/components/Tall";
import { campaignStatus } from "@/lib/catalogue";
import {
  artistFor,
  cleanCopy,
  getArtists,
  getReleases,
  isUpcoming,
  listenLink,
  outReleases,
  pickFeatured,
  presaveLinks,
  realCover,
  releasesFor,
  streamLinks,
  upcomingReleases,
  type Release,
} from "@/lib/content";
import { getSettings } from "@/lib/settings";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

const shell = "shell";

/**
 * ① Home, verbatim Rebellion structure: one hero screen (tagline,
 * circled-number primary nav, Social to Instagram), then the roster
 * wall and the release campaigns. Public pages are Home, Artists,
 * About and Contact only -- there are no standalone artist or
 * release pages, so every release action is the release's external
 * smartlink / pre-save (or no button at all when none exists) and
 * every artist link goes to the Artists page, where the tilted
 * panel carries the artist. Every number, date and link below
 * comes from the live CMS/portal data.
 */
export default async function Home() {
  const [artists, settings] = await Promise.all([getArtists(), getSettings()]);
  const releases = await getReleases(settings.releases_order === "manual" ? "manual" : "date");
  const s = settings;
  // Server component: request time decides upcoming vs out-now.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  const currentArtists = artists.filter((a) => !a.isLegacy);

  const featured = pickFeatured(releases, s.featured_release, now);
  const featuredArtist = featured ? artistFor(featured, currentArtists) : null;

  const upcoming = upcomingReleases(releases, now);
  const next = upcoming.find((r) => r.slug !== featured?.slug) ?? null;

  // Featured campaign slot: the picked/featured release first, then the
  // newest out and the next up, de-duplicated, five at most. The only
  // action is external: pre-save while upcoming, smartlink once out.
  const campaignPool: Release[] = [];
  for (const release of [featured, ...outReleases(releases, now), ...upcoming]) {
    if (release && !campaignPool.some((r) => r.slug === release.slug) && campaignPool.length < 5) {
      campaignPool.push(release);
    }
  }
  const campaigns: Campaign[] = campaignPool.map((release) => {
    const up = isUpcoming(release, now);
    const action = up ? presaveLinks(release)[0] : null;
    const listen = listenLink(release);
    const href = action?.href ?? listen ?? null;
    return {
      slug: release.slug,
      title: release.title,
      artist: release.artist,
      cover: release.cover,
      status: campaignStatus(up, release.releaseDate),
      meta: [release.type].filter(Boolean).join(" · "),
      actionHref: href,
      actionLabel: up ? (action?.label ?? "Pre-save") : "Listen now",
      actionExternal: Boolean(href),
    };
  });

  // Roster wall tiles + tilted panel data (plain, serializable).
  // Latest release links out to its smartlink only; with no external
  // link the panel shows the title and status with no button.
  const wallArtists: WallArtist[] = currentArtists.map((artist) => {
    const own = releasesFor(artist, releases);
    const latestForArtist = outReleases(own, now)[0] ?? own[0] ?? null;
    const listen = latestForArtist ? listenLink(latestForArtist) : null;
    return {
      slug: artist.slug,
      name: artist.name,
      genre: artist.genre,
      bio: artist.bio,
      image: artist.image,
      hasPhoto: realCover(artist.image) !== null,
      latestTitle: latestForArtist?.title ?? null,
      latestMeta: latestForArtist
        ? [latestForArtist.releaseDate].filter(Boolean).join(" · ") || null
        : null,
      latestHref: listen,
      latestExternal: Boolean(listen),
      links: [
        { label: "Spotify", href: artist.spotifyUrl },
        { label: "Apple Music", href: artist.appleMusicUrl },
        { label: "YouTube", href: artist.youtubeUrl },
        { label: "Instagram", href: artist.instagramUrl },
        { label: "TikTok", href: artist.tiktokUrl },
      ].filter((l): l is { label: string; href: string } => Boolean(l.href)),
    };
  });

  // Campaign feed: newest first, upcoming included, one external
  // action each (none when the release has no smartlink yet).
  const campaignFeed = [...releases].slice(0, 5);

  // Section numbers in render order. Hero is ①; roster always renders
  // (the #roster anchor), campaigns only when releases exist.
  let n = 0;
  const idx = () => String(++n).padStart(2, "0");
  const rosterIdx = idx();
  const campaignsIdx = campaignFeed.length > 0 ? idx() : null;

  return (
    <>
      {/* HERO — one paper screen. Tagline is the only headline;
          signature object (hero video in a heat-glow frame) cropped
          top-right; primary nav spread mid-viewport with circled
          numbers; hovering nav floods the screen with the dark
          campaign image and flips the UI white (desktop only). */}
      <section data-section="① Melted Mindz Records" className="hero-rebellion relative flex min-h-[100svh] flex-col overflow-hidden">
        {(realCover(featured?.cover) ?? realCover(featuredArtist?.image)) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={(realCover(featured?.cover) ?? realCover(featuredArtist?.image))!}
            alt=""
            aria-hidden="true"
            className="hero-video-layer absolute inset-0 h-full w-full object-cover brightness-[0.55]"
          />
        ) : null}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-0 z-[5] aspect-[4/5] w-[70vw] max-w-[300px] overflow-hidden sm:right-[10%] sm:w-[36vw] sm:max-w-[480px]"
        >
          <HeroVideo
            src={s.hero_video}
            poster={s.hero_poster}
            posterImage={realCover(featured?.cover) ?? realCover(featuredArtist?.image)}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <span className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_115%,rgba(255,61,46,0.5),transparent_65%)]" />
        </div>
        <HeatGlow>
          <div className={`relative z-10 flex min-h-[100svh] flex-col pb-28 pt-32 sm:pt-36 ${shell}`}>
            <p className="hero-flip mono flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] uppercase tracking-[0.22em] opacity-80">
              <span>Melted Mindz Records</span>
              <span aria-hidden="true" className="h-px w-10 bg-molten" />
              <span>{s.about_based_in}</span>
              <span className="hidden sm:inline">
                {currentArtists.length} artists · {releases.length} releases
              </span>
            </p>
            <h1 className="hero-flip grotesk mt-[12vh] max-w-[16ch] text-[2.6rem] sm:text-[3.6rem] lg:text-[4.2rem]">
              Innovate. Inspire. Amplify.
            </h1>
            <nav aria-label="Primary" className="hero-nav mt-auto pt-24">
              <ul className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:px-[8%]">
                {[
                  { href: "/artists", label: "Artists", mark: "②", external: false },
                  { href: "/about", label: "About", mark: "③", external: false },
                  {
                    href: s.social_instagram || "https://www.instagram.com/meltedmindzrecords",
                    label: "Social",
                    mark: "↗",
                    external: true,
                  },
                  { href: "/contact", label: "Contact", mark: "④", external: false },
                ].map((item) => (
                  <li key={item.label}>
                    {item.external ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Social — Melted Mindz Records on Instagram (opens in a new tab)"
                        className="hero-flip grotesk inline-flex min-h-11 flex-col justify-end text-[1.9rem] leading-none lg:items-center lg:text-[2.2rem]"
                      >
                        <span aria-hidden="true" className="mono mb-2 text-[13px] tracking-normal">
                          {item.mark}
                        </span>
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        className="hero-flip grotesk inline-flex min-h-11 flex-col justify-end text-[1.9rem] leading-none lg:items-center lg:text-[2.2rem]"
                      >
                        <span aria-hidden="true" className="mono mb-2 text-[13px] tracking-normal">
                          {item.mark}
                        </span>
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
            <p className="hero-flip mono mt-16 text-[11px] uppercase tracking-[0.2em] opacity-70 lg:mt-20">
              ① {cleanCopy(s.label_text)} {cleanCopy(s.tagline)}
            </p>
          </div>
        </HeatGlow>
      </section>

      {/* THE ROSTER WALL — always rendered so #roster exists;
          the admin toggle controls the wall, not the anchor. */}
      <section id="roster" data-section={`${rosterIdx} · Artists`} aria-labelledby="roster-wall-title" className="paper scroll-mt-24">
        <div className={`${shell} section-pad`}>
          <SectionHead
            index={rosterIdx}
            eyebrow="The roster"
            title="Artists"
            id="roster-wall-title"
            link={{ href: "/artists", label: "Search the roster" }}
          />
          {s.show_all_artists ? (
            <>
              <RosterWall artists={wallArtists} demoUrl={s.demo_url} />
              <p className="mono mt-16 text-[11px] uppercase tracking-[0.16em] opacity-60">
                Tap an artist for their panel
              </p>
            </>
          ) : (
            <p className="mono text-[11px] uppercase tracking-[0.16em] opacity-70">
              The full roster lives on the{" "}
              <Link href="/artists" className="underline underline-offset-4">
                Artists page
              </Link>
              .
            </p>
          )}
        </div>
      </section>

      {/* CAMPAIGNS — now / next. Covers and titles are not links;
          the single action per release is its external smartlink /
          pre-save, and releases without one show status only. */}
      {campaignFeed.length > 0 ? (
        <section data-section={`${campaignsIdx} · Campaigns`} aria-labelledby="campaigns-title" className="ink-section">
          <div className={`${shell} section-pad`}>
            <SectionHead
              index={campaignsIdx ?? undefined}
              eyebrow="Campaigns"
              title="Now / next"
              id="campaigns-title"
            />
            {campaigns.length > 0 ? (
              <div className="mb-20 border-b border-white/12 pb-16">
                <CampaignRotator campaigns={campaigns} />
              </div>
            ) : null}
            <div className="divide-y divide-white/12 border-y border-white/12">
              {campaignFeed.map((release) => {
                const up = isUpcoming(release, now);
                const action = up ? presaveLinks(release)[0] : null;
                const listen = listenLink(release);
                const href = action?.href ?? listen;
                const cover = (
                  <SafeImage
                    src={release.cover}
                    alt={`${release.title} cover art`}
                    fallbackTitle={release.title}
                    fallbackSubtitle={release.artist}
                    sizes="96px"
                    className="card-img object-cover transition duration-700 group-hover:scale-[1.05]"
                  />
                );
                return (
                  <article
                    key={release.slug}
                    className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-5 py-6 sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:gap-8"
                  >
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${up ? (action?.label ?? "Pre-save") : "Listen to"} ${release.title} by ${release.artist}`}
                        className="card-lift group relative block aspect-square overflow-hidden ring-1 ring-white/10"
                      >
                        {cover}
                      </a>
                    ) : (
                      <div className="card-lift group relative block aspect-square overflow-hidden ring-1 ring-white/10">
                        {cover}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="mono flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.16em]">
                        <span className={up ? "text-white/75" : "text-molten"}>
                          {campaignStatus(up, release.releaseDate)}
                        </span>
                        {release.type ? <span className="text-white/55">{release.type}</span> : null}
                      </p>
                      <h3 className="display mt-2 break-words text-[2.2rem] leading-[0.95] text-white sm:text-[3rem]">
                        <Tall>{release.title}</Tall>
                      </h3>
                      <p className="caps mt-1.5 text-[13px] text-white/80">
                        <Link href="/artists" className="wipe inline-flex min-h-11 items-center pb-1">
                          <Tall>{release.artist}</Tall>
                        </Link>
                      </p>
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="caps mt-4 inline-flex min-h-11 items-center bg-white px-5 py-2.5 text-[11px] text-black transition hover:bg-molten sm:hidden"
                        >
                          {up ? (action?.label ?? "Pre-save") : "Listen now"} ↗
                        </a>
                      ) : null}
                    </div>
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="caps hidden min-h-11 items-center bg-white px-6 py-3 text-[12px] text-black transition hover:bg-molten sm:inline-flex"
                      >
                        {up ? (action?.label ?? "Pre-save") : "Listen now"} ↗
                      </a>
                    ) : null}
                  </article>
                );
              })}
            </div>

            {next && next.releaseAt ? (
              <div className="mt-14 grid items-center gap-8 border border-white/15 bg-white/[0.03] p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-14">
                <div className="min-w-0">
                  <p className="mono flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-white/80">
                    <span className="pulse-dot inline-block h-2.5 w-2.5 rounded-full bg-molten" aria-hidden="true" />
                    Next up · {[next.type, next.releaseDate].filter(Boolean).join(" · ")}
                  </p>
                  <h3 className="display mt-3 break-words text-[3.4rem] sm:text-[5rem]">
                    <Tall>{next.title}</Tall>
                  </h3>
                  <p className="caps mt-2 text-[15px] text-white">
                    <Link href="/artists" className="wipe inline-flex min-h-11 items-center pb-1">
                      <Tall>{next.artist}</Tall>
                    </Link>
                  </p>
                </div>
                <Countdown
                  to={next.releaseAt}
                  serverNow={now}
                  before={presaveLinks(next)}
                  after={streamLinks(next)}
                  name={next.title}
                />
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </>
  );
}
