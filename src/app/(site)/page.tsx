import Link from "next/link";

import CampaignRotator, { type Campaign } from "@/components/CampaignRotator";
import Countdown from "@/components/Countdown";
import HeatGlow from "@/components/HeatGlow";
import HeroVideo from "@/components/HeroVideo";
import { SocialIcons } from "@/components/LinkButtons";
import Marquee from "@/components/Marquee";
import MerchSection from "@/components/MerchSection";
import ReleaseCard from "@/components/ReleaseCard";
import Reveal from "@/components/Reveal";
import RosterWall, { type WallArtist } from "@/components/RosterWall";
import SafeImage from "@/components/SafeImage";
import SectionHead from "@/components/SectionHead";
import Tall from "@/components/Tall";
import {
  behindTheScenesNotes,
  campaignStatus,
  catalogueCodes,
  usableImage,
} from "@/lib/catalogue";
import {
  artistFor,
  cleanCopy,
  getArtists,
  getNews,
  getReleases,
  isUpcoming,
  listenLink,
  outReleases,
  pickFeatured,
  presaveLinks,
  releasesFor,
  streamLinks,
  upcomingReleases,
  type Release,
} from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { SHOP_URL } from "@/lib/site";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

const hot = "caps btn-hot flex-1 sm:flex-none";
const line = "caps btn-line flex-1 sm:flex-none";
const shell = "shell";

/**
 * One coherent label site, three directions folded together:
 *
 *  A+ (lead)  The roster wall: all current artists as graded photo
 *             tiles under the tagline, slide-over artist panels,
 *             featured campaign slot, A-Z editorial index. Atlantic
 *             artist pages stay the deep layer underneath.
 *  B          Catalogue discipline underneath: derived catalogue
 *             codes (see src/lib/catalogue.ts), structured release
 *             objects, Behind The Scenes notes from real release
 *             copy, year-grouped archive on /releases, mono metadata.
 *  C          Campaign energy folded in: stacked campaign cards,
 *             molten ticker, featured artist, a listen rail from
 *             real releases (no playlist exists in the data, so none
 *             is faked), dated news.
 *
 * One metaphor runs through it -- molten / heat / forge -- in
 * near-black, chrome neutrals and sparing molten red. Every number,
 * date and link below comes from the live CMS/portal data; empty
 * states say so instead of inventing content.
 */
export default async function Home() {
  const [artists, settings, news] = await Promise.all([getArtists(), getSettings(), getNews()]);
  const releases = await getReleases(settings.releases_order === "manual" ? "manual" : "date");
  const s = settings;
  // Server component: request time decides upcoming vs out-now.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  const currentArtists = artists.filter((a) => !a.isLegacy);
  const codes = catalogueCodes(releases);
  const codeOf = (release: Release) => codes.get(release.slug) ?? null;

  const featured = pickFeatured(releases, s.featured_release, now);
  const featuredArtist = featured ? artistFor(featured, currentArtists) : null;

  const upcoming = upcomingReleases(releases, now);
  const next = upcoming.find((r) => r.slug !== featured?.slug) ?? null;
  const nextArtist = next ? artistFor(next, currentArtists) : null;
  const latest = outReleases(releases, now).filter((r) => r.slug !== featured?.slug).slice(0, 4);

  // Featured campaign slot: the picked/featured release first, then the
  // newest out and the next up, de-duplicated, five at most.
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
    return {
      slug: release.slug,
      title: release.title,
      artist: release.artist,
      cover: release.cover,
      status: campaignStatus(up, release.releaseDate),
      meta: [codeOf(release), release.type].filter(Boolean).join(" · "),
      actionHref: action?.href ?? listen ?? `/releases/${release.slug}`,
      actionLabel: up ? (action?.label ?? "Pre-save") : listen ? "Listen now" : "Release details",
      actionExternal: Boolean(action?.href ?? listen),
    };
  });

  // Roster wall tiles + slide-over panel data (plain, serializable).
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
      hasPhoto: usableImage(artist.image) !== null,
      latestTitle: latestForArtist?.title ?? null,
      latestMeta: latestForArtist
        ? [codeOf(latestForArtist), latestForArtist.releaseDate].filter(Boolean).join(" · ") || null
        : null,
      latestHref: listen ?? (latestForArtist ? `/releases/${latestForArtist.slug}` : null),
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

  // A-Z editorial index (secondary roster access, industry visitors).
  const indexArtists = [...currentArtists].sort((a, b) =>
    a.name.trim().localeCompare(b.name.trim(), "en", { sensitivity: "base", numeric: true }),
  );

  // Featured artist (spotlight pick from /admin/homepage, else first
  // roster artist who is not behind the lead campaign).
  const picked =
    s.spotlight_artist !== "auto"
      ? currentArtists.find((a) => a.slug === s.spotlight_artist)
      : undefined;
  const spot = picked ?? currentArtists.find((a) => a.slug !== featuredArtist?.slug) ?? featuredArtist ?? currentArtists[0] ?? null;
  const spotReleases = spot ? releasesFor(spot, releases) : [];
  const spotLatest = outReleases(spotReleases, now)[0] ?? spotReleases[0] ?? null;
  const spotVideo = spotLatest?.youtubeUrl ?? spot?.youtubeUrl ?? null;
  const spotLinks = spot
    ? [
        { label: "Spotify", href: spot.spotifyUrl },
        { label: "Apple Music", href: spot.appleMusicUrl },
        { label: "YouTube", href: spot.youtubeUrl },
        { label: "Instagram", href: spot.instagramUrl },
        { label: "TikTok", href: spot.tiktokUrl },
      ]
    : [];

  // Campaign feed: newest first, upcoming included, one action each.
  const campaignFeed = [...releases].slice(0, 5);
  // Listen rail: real out-now releases only, labelled as what it is.
  const listenRail = outReleases(releases, now).slice(0, 6);
  const notes = behindTheScenesNotes(releases, 4);

  const ticker = [
    "Innovate. Inspire. Amplify.",
    ...(featured ? [`${featured.title} — ${featured.artist}`] : []),
    ...(next ? [`${next.title} — ${next.releaseDate}`] : []),
    cleanCopy(s.tagline),
  ].filter(Boolean);

  let n = 0;
  const idx = () => String(++n).padStart(2, "0");

  return (
    <>
      {/* HERO — one paper screen. Tagline is the only headline;
          signature object (hero video in a heat-glow frame) cropped
          top-right; primary nav spread mid-viewport with circled
          numbers; hovering nav floods the screen with the dark
          campaign image and flips the UI white (desktop only). */}
      <section data-section="① Melted Mindz Records" className="hero-rebellion relative flex min-h-[100svh] flex-col overflow-hidden">
        {(usableImage(featured?.cover) ?? usableImage(featuredArtist?.image)) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={(usableImage(featured?.cover) ?? usableImage(featuredArtist?.image))!}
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
            posterImage={usableImage(featured?.cover) ?? usableImage(featuredArtist?.image)}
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
                  { href: "/artists", label: "Artists", mark: "②" },
                  { href: "/releases", label: "Releases", mark: "③" },
                  { href: "/news", label: "News", mark: "④" },
                  { href: "/about", label: "About", mark: "⑤" },
                ].map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="hero-flip grotesk inline-flex min-h-11 flex-col justify-end text-[1.9rem] leading-none lg:items-center lg:text-[2.2rem]"
                    >
                      <span aria-hidden="true" className="mono mb-2 text-[13px] tracking-normal">
                        {item.mark}
                      </span>
                      {item.label}
                    </Link>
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

      {s.show_ticker && ticker.length > 0 ? (
        <Marquee items={ticker} label="Label tagline and current releases" variant="ticker" />
      ) : null}

      {/* 01 — THE ROSTER WALL (A+) */}
      {s.show_all_artists ? (
        <section data-section="01 · Artists" aria-labelledby="roster-wall-title" className="paper">
          <div className={`${shell} section-pad`}>
            <SectionHead
              index={idx()}
              eyebrow="The roster"
              title="Artists"
              id="roster-wall-title"
              link={{ href: "/artists", label: "Search the roster" }}
            />
            <RosterWall artists={wallArtists} demoUrl={s.demo_url} />
            <p className="mono mt-16 text-[11px] uppercase tracking-[0.16em] opacity-60">
              Tap an artist for their panel · Full pages carry discography, links and mailing list
            </p>
          </div>
        </section>
      ) : null}

      {/* 02 — CAMPAIGN FEED (C) */}
      {campaignFeed.length > 0 ? (
        <section data-section="02 · Campaigns" aria-labelledby="campaigns-title" className="ink-section">
          <div className={`${shell} section-pad`}>
            <SectionHead
              index={idx()}
              eyebrow="Campaigns"
              title="Now / next"
              id="campaigns-title"
              link={{ href: "/releases", label: "All releases" }}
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
                return (
                  <article
                    key={release.slug}
                    className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-5 py-6 sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:gap-8"
                  >
                    <Link
                      href={`/releases/${release.slug}`}
                      aria-label={`${release.title} by ${release.artist} — release details`}
                      className="card-lift group relative block aspect-square overflow-hidden ring-1 ring-white/10"
                    >
                      <SafeImage
                        src={release.cover}
                        alt={`${release.title} cover art`}
                        fallbackTitle={release.title}
                        fallbackSubtitle={release.artist}
                        sizes="96px"
                        className="card-img object-cover transition duration-700 group-hover:scale-[1.05]"
                      />
                    </Link>
                    <div className="min-w-0">
                      <p className="mono flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.16em]">
                        <span className={up ? "text-white/75" : "text-molten"}>
                          {campaignStatus(up, release.releaseDate)}
                        </span>
                        {codeOf(release) ? <span className="text-white/55">{codeOf(release)}</span> : null}
                        {release.type ? <span className="text-white/55">{release.type}</span> : null}
                      </p>
                      <h3 className="display mt-2 break-words text-[2.2rem] leading-[0.95] text-white sm:text-[3rem]">
                        <Link href={`/releases/${release.slug}`} className="transition hover:text-molten">
                          <Tall>{release.title}</Tall>
                        </Link>
                      </h3>
                      <p className="caps mt-1.5 text-[13px] text-white/80">
                        <Tall>{release.artist}</Tall>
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
                    ) : (
                      <Link
                        href={`/releases/${release.slug}`}
                        className="caps hidden min-h-11 items-center border border-white/50 px-6 py-3 text-[12px] text-white transition hover:bg-white hover:text-black sm:inline-flex"
                      >
                        Release details
                      </Link>
                    )}
                  </article>
                );
              })}
            </div>

            {next && next.releaseAt ? (
              <div className="mt-14 grid items-center gap-8 border border-white/15 bg-white/[0.03] p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-14">
                <div className="min-w-0">
                  <p className="mono flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-white/80">
                    <span className="pulse-dot inline-block h-2.5 w-2.5 rounded-full bg-molten" aria-hidden="true" />
                    Next up · {[codeOf(next), next.type, next.releaseDate].filter(Boolean).join(" · ")}
                  </p>
                  <h3 className="display mt-3 break-words text-[3.4rem] sm:text-[5rem]">
                    <Tall>{next.title}</Tall>
                  </h3>
                  <p className="caps mt-2 text-[15px] text-white">
                    {nextArtist ? (
                      <Link href={`/artists/${nextArtist.slug}`} className="wipe inline-flex min-h-11 items-center pb-1">
                        <Tall>{next.artist}</Tall>
                      </Link>
                    ) : (
                      <Tall>{next.artist}</Tall>
                    )}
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

      {/* 03 — LATEST RELEASES, CATALOGUE OBJECTS (B) */}
      {s.show_latest && latest.length > 0 ? (
        <section data-section="03 · Latest releases" aria-labelledby="latest-title" className="paper">
          <div className={`${shell} section-pad`}>
            <SectionHead
              index={idx()}
              eyebrow="The catalogue"
              title="Latest releases"
              id="latest-title"
              link={{ href: "/releases", label: "Year-by-year archive" }}
            />
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
              {latest.map((release, i) => (
                <Reveal key={release.slug} delay={i * 80}>
                  <ReleaseCard release={release} code={codeOf(release)} priority={i < 2} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 04 — FEATURED ARTIST (C) */}
      {s.show_spotlight && spot ? (
        <section data-section="04 · Featured artist" aria-labelledby="spotlight-title" className="ink-section relative overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_12%_35%,rgba(255,61,46,0.22),transparent_60%)]" />
          <div className={`relative section-pad ${shell}`}>
            <SectionHead index={idx()} eyebrow="Featured artist" title="Spotlight" id="spotlight-title" />
            <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-20">
              <Reveal color>
                <Link href={`/artists/${spot.slug}`} className="group relative block aspect-[4/5] overflow-hidden bg-zinc-900 ring-1 ring-white/10">
                  <SafeImage
                    src={usableImage(spot.image) ? spot.image : null}
                    alt={spot.name}
                    fallbackTitle={spot.name}
                    fallbackSubtitle={spot.genre || undefined}
                    sizes="(max-width: 1024px) 100vw, 46vw"
                    className="tile-grade object-cover object-[50%_25%] transition duration-700 group-hover:scale-[1.04]"
                  />
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 origin-left scale-x-0 bg-molten transition-transform duration-500 group-hover:scale-x-100" />
                </Link>
              </Reveal>
              <Reveal delay={120} className="min-w-0">
                {spot.genre ? (
                  <p className="mono text-[11px] uppercase tracking-[0.18em] text-molten">{spot.genre}</p>
                ) : null}
                <h3 className="display type-page mt-3 break-words">
                  <Tall>{spot.name}</Tall>
                </h3>
                {spot.bio ? (
                  <p className="mt-7 max-w-xl text-[19px] leading-[1.6] text-white/85 sm:text-[21px]">{spot.bio}</p>
                ) : null}
                {spotLatest ? (
                  <p className="mono mt-7 text-[11px] uppercase tracking-[0.16em] text-white/70">
                    Latest · {spotLatest.title}
                    {spotLatest.releaseDate ? ` · ${spotLatest.releaseDate}` : ""}
                    {codeOf(spotLatest) ? ` · ${codeOf(spotLatest)}` : ""}
                  </p>
                ) : null}
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link href={`/artists/${spot.slug}`} className={hot}>
                    Meet {spot.name} <span aria-hidden="true">→</span>
                  </Link>
                  {spotVideo ? (
                    <a href={spotVideo} target="_blank" rel="noopener noreferrer" className={line}>
                      Watch <span aria-hidden="true">↗</span>
                    </a>
                  ) : null}
                </div>
                <div className="mt-7">
                  <SocialIcons links={spotLinks} size="sm" labelPrefix={spot.name} />
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      ) : null}

      {/* 05 — BEHIND THE SCENES (B): real release copy only */}
      <section data-section="05 · Release notes" aria-labelledby="notes-title" className="paper">
        <div className={`${shell} section-pad`}>
          <SectionHead index={idx()} eyebrow="Behind the scenes" title="Release notes" id="notes-title" />
          {notes.length > 0 ? (
            <div className="grid gap-px border border-white/12 bg-white/12 md:grid-cols-2 xl:grid-cols-4">
              {notes.map((note) => (
                <article key={note.slug} className="flex flex-col bg-black p-6 sm:p-7">
                  <p className="mono text-[11px] uppercase tracking-[0.16em] text-white/60">
                    {note.date} · {note.artist}
                  </p>
                  <h3 className="display mt-3 break-words text-[2rem] leading-[0.95] text-white">
                    <Link href={`/releases/${note.slug}`} className="transition hover:text-molten">
                      <Tall>{note.title}</Tall>
                    </Link>
                  </h3>
                  <p className="mt-4 line-clamp-6 flex-1 text-[15px] leading-7 text-white/75">{note.note}</p>
                  <Link
                    href={`/releases/${note.slug}`}
                    className="caps mt-6 inline-flex min-h-11 items-center text-[11px] text-white/85 transition hover:text-white"
                  >
                    <span className="wipe pb-1">Read the release</span>
                    <span aria-hidden="true" className="ml-2">→</span>
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <p className="border border-white/15 px-6 py-14 text-center text-lg text-white/80">
              Release notes appear here as records are published with their stories.
            </p>
          )}
        </div>
      </section>

      {/* 06 — LISTEN RAIL (C): no playlist in the data, so this is
          labelled exactly what it is -- the latest catalogue, to play. */}
      {listenRail.length > 0 ? (
        <section data-section="06 · Listen" aria-labelledby="listen-title" className="ink-section">
          <div className={`${shell} section-pad`}>
            <SectionHead
              index={idx()}
              eyebrow="Listen"
              title="Latest from the catalogue"
              id="listen-title"
              link={{ href: "/releases", label: "All releases" }}
            />
            <ol className="divide-y divide-white/12 border-y border-white/12">
              {listenRail.map((release, i) => {
                const listen = listenLink(release);
                return (
                  <li
                    key={release.slug}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 py-4 sm:gap-8 sm:py-5"
                  >
                    <span className="mono text-[12px] text-white/55">{String(i + 1).padStart(2, "0")}</span>
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold text-white sm:text-xl">
                        <Link href={`/releases/${release.slug}`} className="transition hover:text-molten">
                          {release.title}
                        </Link>
                        <span className="font-normal text-white/70"> — {release.artist}</span>
                      </p>
                      <p className="mono mt-1 text-[11px] uppercase tracking-[0.14em] text-white/55">
                        {[codeOf(release), release.type, release.releaseDate].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    {listen ? (
                      <a
                        href={listen}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Listen to ${release.title} by ${release.artist}`}
                        className="caps inline-flex min-h-11 items-center border border-white/50 px-5 py-2.5 text-[11px] text-white transition hover:bg-white hover:text-black"
                      >
                        Listen ↗
                      </a>
                    ) : (
                      <Link
                        href={`/releases/${release.slug}`}
                        className="caps inline-flex min-h-11 items-center border border-white/30 px-5 py-2.5 text-[11px] text-white/80 transition hover:bg-white hover:text-black"
                      >
                        Details
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      ) : null}

      {/* 07 — NEWS (C): dated label announcements */}
      {news.length > 0 ? (
        <section data-section="07 · News" aria-labelledby="home-news-title" className="paper">
          <div className={`${shell} section-pad`}>
            <SectionHead
              index={idx()}
              eyebrow="Announcements"
              title="News"
              id="home-news-title"
              link={{ href: "/news", label: "All news" }}
            />
            <div className="divide-y divide-white/12 border-y border-white/12">
              {news.slice(0, 3).map((item) => (
                <article key={item.slug} className="grid gap-3 py-6 sm:grid-cols-[190px_minmax(0,1fr)_auto] sm:items-center sm:gap-8">
                  <p className="mono text-[11px] uppercase tracking-[0.14em] text-white/65">
                    {item.date}
                    <span className="block text-white/45">{item.category}</span>
                  </p>
                  <div className="min-w-0">
                    <h3 className="text-xl font-semibold leading-snug text-white sm:text-2xl">{item.title}</h3>
                    {item.description ? (
                      <p className="mt-2 line-clamp-2 max-w-3xl text-[15px] leading-7 text-white/70">{item.description}</p>
                    ) : null}
                  </div>
                  {item.link ? (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="caps inline-flex min-h-11 w-fit items-center border border-white/50 px-5 py-3 text-[11px] text-white transition hover:bg-white hover:text-black"
                    >
                      Read the story ↗
                    </a>
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 08 — A-Z EDITORIAL INDEX (A secondary / B index-first) */}
      {indexArtists.length > 0 ? (
        <section data-section="08 · Index A–Z" aria-labelledby="index-title" className="ink-section">
          <div className={`${shell} section-pad`}>
            <SectionHead
              index={idx()}
              eyebrow="Index"
              title="A–Z"
              id="index-title"
              link={{ href: "/artists", label: "Artists page" }}
            />
            <ul className="divide-y divide-white/12 border-y border-white/12">
              {indexArtists.map((artist) => {
                const own = releasesFor(artist, releases);
                const latestForArtist = outReleases(own, now)[0] ?? own[0] ?? null;
                return (
                  <li key={artist.slug}>
                    <Link
                      href={`/artists/${artist.slug}`}
                      className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 py-4 transition sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:py-5"
                    >
                      <span className="display break-words text-[2rem] leading-none text-white transition group-hover:text-molten sm:text-[2.6rem]">
                        <Tall>{artist.name}</Tall>
                      </span>
                      <span className="mono hidden text-[11px] uppercase tracking-[0.14em] text-white/65 sm:block">
                        {artist.genre || "—"}
                      </span>
                      <span className="mono hidden truncate text-[11px] uppercase tracking-[0.14em] text-white/65 sm:block">
                        {latestForArtist ? latestForArtist.title : "No releases listed yet"}
                      </span>
                      <span className="mono text-[11px] text-white/55">
                        {own.length} {own.length === 1 ? "release" : "releases"} →
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {/* 09 — SHOP (real store only) */}
      <MerchSection index={idx()} />

      {/* 10 — THE LABEL: proof from the live catalogue, nothing invented */}
      {s.show_label ? (
        <section data-section="10 · The label" className="ink-section relative overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(255,61,46,0.28),transparent_60%)]" />
          <div className={`section-pad relative text-center ${shell}`}>
            <Reveal>
              <p className="mono text-[11px] uppercase tracking-[0.28em] text-white/60">
                {idx()} · {s.label_eyebrow}
              </p>
              <p className="grotesk mx-auto mt-6 max-w-4xl text-[2.4rem] sm:text-[3.4rem] lg:text-[4rem]">
                {cleanCopy(s.label_text)}{" "}
                <span className="text-white underline decoration-molten decoration-4 underline-offset-8">
                  {cleanCopy(s.tagline)}
                </span>
              </p>
              <dl className="mx-auto mt-12 grid max-w-3xl grid-cols-3 divide-x divide-white/15 border-y border-white/15">
                <div className="px-3 py-6 sm:px-4">
                  <dt className="mono text-[10px] uppercase tracking-[0.16em] text-white/65 sm:text-[11px]">Public roster</dt>
                  <dd className="display mt-2 text-4xl text-white sm:text-5xl">{currentArtists.length}</dd>
                </div>
                <div className="px-3 py-6 sm:px-4">
                  <dt className="mono text-[10px] uppercase tracking-[0.16em] text-white/65 sm:text-[11px]">Releases listed</dt>
                  <dd className="display mt-2 text-4xl text-white sm:text-5xl">{releases.length}</dd>
                </div>
                <div className="px-3 py-6 sm:px-4">
                  <dt className="mono text-[10px] uppercase tracking-[0.16em] text-white/65 sm:text-[11px]">Based in</dt>
                  <dd className="display mt-2 break-words text-2xl leading-tight text-white sm:text-3xl">
                    {s.about_based_in}
                  </dd>
                </div>
              </dl>
            </Reveal>
            <Reveal delay={150} className="mt-12 flex flex-wrap justify-center gap-3">
              <a href={s.demo_url} target="_blank" rel="noopener noreferrer" className={hot}>
                Get signed <span aria-hidden="true">↗</span>
              </a>
              <Link href="/about" className={line}>
                About MMR
              </Link>
              <a href={SHOP_URL} className={line}>
                Shop
              </a>
              <Link href="/contact" className={line}>
                Contact
              </Link>
            </Reveal>
            <p className="mono mt-10 text-[11px] uppercase tracking-[0.18em] text-white/60">
              New releases and label news — <a href="#newsletter" className="text-white underline underline-offset-4 hover:text-molten">join the mailing list</a>
            </p>
          </div>
        </section>
      ) : null}
    </>
  );
}
