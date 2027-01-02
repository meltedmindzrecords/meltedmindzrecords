import Link from "next/link";

import ArtistCard from "@/components/ArtistCard";
import Countdown from "@/components/Countdown";
import HeroVideo from "@/components/HeroVideo";
import { SocialIcons } from "@/components/LinkButtons";
import Marquee from "@/components/Marquee";
import MerchSection from "@/components/MerchSection";
import ReleaseCard from "@/components/ReleaseCard";
import Reveal from "@/components/Reveal";
import SafeImage from "@/components/SafeImage";
import SectionHead from "@/components/SectionHead";
import Tall from "@/components/Tall";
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
  realCover,
  releasesFor,
  streamLinks,
  upcomingReleases,
  type Artist,
} from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { SHOP_URL } from "@/lib/site";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

const hot = "caps btn-hot flex-1 sm:flex-none";
const line = "caps btn-line flex-1 sm:flex-none";
const shell = "shell";

/**
 * Major-label homepage structure, following the frontline-label pattern:
 * one lead campaign, latest releases, a featured artist/video moment, a
 * curated artist selection, shop, restrained news and the label statement.
 * The complete roster deliberately lives on /artists — the homepage is an
 * editorial front door, not a directory.
 */
export default async function Home() {
  const [artists, settings, news] = await Promise.all([getArtists(), getSettings(), getNews()]);
  const releases = await getReleases(settings.releases_order === "manual" ? "manual" : "date");
  const s = settings;
  // Server component: request time decides upcoming vs out-now.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  const currentArtists = artists.filter((a) => !a.isLegacy);
  const featured = pickFeatured(releases, s.featured_release, now);
  const featuredArtist = featured ? artistFor(featured, currentArtists) : null;
  const featuredUpcoming = featured ? isUpcoming(featured, now) : false;
  const featuredListen = featured ? listenLink(featured) : null;

  const upcoming = upcomingReleases(releases, now).filter((r) => r.slug !== featured?.slug);
  const next = upcoming[0] ?? null;
  const nextArtist = next ? artistFor(next, currentArtists) : null;

  const latest = outReleases(releases, now).filter((r) => r.slug !== featured?.slug).slice(0, 4);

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

  // Curated selection: spotlight first, then artists behind the newest
  // releases, then CMS order. Five editorial features maximum — never the
  // full roster. The complete public roster is one tap away on /artists.
  const curated: Artist[] = [];
  const addCurated = (artist: Artist | null | undefined) => {
    if (artist && !curated.some((a) => a.slug === artist.slug) && curated.length < 5) {
      curated.push(artist);
    }
  };
  addCurated(spot);
  for (const release of [...latest, ...(next ? [next] : [])]) addCurated(artistFor(release, currentArtists));
  for (const artist of currentArtists) addCurated(artist);

  const ticker = [
    ...(featured ? [`${featured.title} — ${featured.artist}`] : []),
    ...latest.slice(0, 3).map((r) => r.title),
    "Official merchandise",
    cleanCopy(s.tagline),
  ].filter(Boolean);

  const newestNewsAt = news[0] ? Date.parse(news[0].date) : NaN;
  const newsIsCurrent = Number.isFinite(newestNewsAt) && now - newestNewsAt < 120 * 24 * 60 * 60 * 1000;

  let n = 0;
  const idx = () => String(++n).padStart(2, "0");

  return (
    <>
      {/* 01 — LEAD CAMPAIGN */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden bg-black">
        <HeroVideo
          src={s.hero_video}
          poster={s.hero_poster}
          // Never the fallback logo as a full-bleed poster: real cover,
          // else the artist photo, else no poster (HeroVideo's own
          // backdrop). Artist images carry the same sentinel.
          posterImage={realCover(featured?.cover) ?? realCover(featuredArtist?.image)}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/25" />
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_82%_8%,rgba(255,61,46,0.32),transparent_55%)]" />

        <div className={`relative z-10 pb-20 pt-32 sm:pb-24 ${shell}`}>
          {featured ? (
            <div className="grid items-end gap-12 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="min-w-0">
                <p className="rise caps flex flex-wrap items-center gap-3 text-[12px] text-white sm:text-[13px]">
                  <span className="pulse-dot inline-block h-2.5 w-2.5 rounded-full bg-molten" aria-hidden="true" />
                  {s.hero_eyebrow || (
                    <>
                      {featuredUpcoming ? "Coming soon" : "Out now"} · {featured.type || "Release"}
                      {featured.releaseDate ? ` · ${featured.releaseDate}` : ""}
                    </>
                  )}
                </p>
                <h1 className="display type-hero mt-5 max-w-[12ch] overflow-hidden pb-[0.04em]">
                  <span className="rise block" style={{ ["--d" as string]: "120ms" }}>
                    <Tall>{s.hero_headline || featured.title}</Tall>
                  </span>
                </h1>
                <p
                  className="rise caps mt-5 text-[18px] text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.9)] sm:text-[24px]"
                  style={{ ["--d" as string]: "260ms" }}
                >
                  <Tall>{s.hero_subtext || featured.artist}</Tall>
                </p>
                <div className="rise mt-9 flex flex-wrap gap-3" style={{ ["--d" as string]: "380ms" }}>
                  {featuredUpcoming && presaveLinks(featured)[0] ? (
                    <a href={presaveLinks(featured)[0].href} target="_blank" rel="noopener noreferrer" className={hot}>
                      Pre-save <span aria-hidden="true">↗</span>
                    </a>
                  ) : featuredListen ? (
                    <a href={featuredListen} target="_blank" rel="noopener noreferrer" className={hot}>
                      Listen now <span aria-hidden="true">↗</span>
                    </a>
                  ) : null}
                  {featured.youtubeUrl ? (
                    <a href={featured.youtubeUrl} target="_blank" rel="noopener noreferrer" className={line}>
                      Watch <span aria-hidden="true">↗</span>
                    </a>
                  ) : null}
                  {featuredArtist ? (
                    <Link href={`/artists/${featuredArtist.slug}`} className={line}>
                      View artist
                    </Link>
                  ) : null}
                  <a href={SHOP_URL} className={line}>
                    Shop
                  </a>
                </div>
                {featuredUpcoming && featured.releaseAt ? (
                  <Countdown to={featured.releaseAt} serverNow={now} size="sm" className="rise mt-8 max-w-xl" name={featured.title} />
                ) : null}
              </div>

              <Link
                href={`/releases/${featured.slug}`}
                aria-label={`${featured.title} by ${featured.artist} — release details`}
                className="card-lift rise group relative block aspect-square w-44 overflow-hidden shadow-[0_40px_90px_rgba(0,0,0,0.75)] ring-1 ring-white/15 sm:w-56 lg:w-full"
                style={{ ["--d" as string]: "500ms" }}
              >
                <SafeImage
                  src={featured.cover}
                  alt={`${featured.title} cover art`}
                  fallbackTitle={featured.title}
                  fallbackSubtitle={featured.artist}
                  sizes="(max-width: 640px) 176px, (max-width: 1024px) 224px, 340px"
                  priority
                  className="card-img object-cover transition duration-700 group-hover:scale-[1.04]"
                />
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 origin-left scale-x-0 bg-molten transition-transform duration-500 group-hover:scale-x-100" />
              </Link>
            </div>
          ) : (
            <h1 className="display type-hero">
              <span className="rise block">Melted Mindz</span>
              <span className="rise block text-melt" style={{ ["--d" as string]: "150ms" }}>
                Records
              </span>
            </h1>
          )}
        </div>
      </section>

      {s.show_ticker && ticker.length > 0 ? <Marquee items={ticker} label="Current campaign and releases" /> : null}

      {/* 02 — LATEST RELEASES */}
      {s.show_latest && latest.length > 0 ? (
        <section aria-labelledby="latest-title" className="border-b border-white/10">
          <div className={`${shell} section-pad`}>
            <SectionHead
              index={idx()}
              eyebrow="New music"
              title="Latest releases"
              id="latest-title"
              link={{ href: "/releases", label: "All releases" }}
            />
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
              {latest.map((release, i) => (
                <Reveal key={release.slug} delay={i * 80}>
                  <ReleaseCard release={release} priority={i < 2} />
                </Reveal>
              ))}
            </div>

            {next && next.releaseAt ? (
              <div className="mt-16 grid items-center gap-8 border border-white/15 bg-white/[0.03] p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-14">
                <div className="min-w-0">
                  <p className="caps flex items-center gap-3 text-[12px] text-white/80">
                    <span className="pulse-dot inline-block h-2.5 w-2.5 rounded-full bg-molten" aria-hidden="true" />
                    Next up · {[next.type, next.releaseDate].filter(Boolean).join(" · ")}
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

      {/* 03 — FEATURED ARTIST / WATCH */}
      {s.show_spotlight && spot ? (
        <section aria-labelledby="spotlight-title" className="relative overflow-hidden border-b border-white/10 bg-[#0d0504]">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_12%_35%,rgba(255,61,46,0.26),transparent_60%)]" />
          <div className={`relative section-pad ${shell}`}>
            <SectionHead index={idx()} eyebrow="Featured artist" title="Spotlight" id="spotlight-title" />
            <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-20">
              <Reveal color>
                <Link href={`/artists/${spot.slug}`} className="group relative block aspect-[4/5] overflow-hidden bg-zinc-900 ring-1 ring-white/10">
                  <SafeImage
                    src={spot.image}
                    alt={spot.name}
                    fallbackTitle={spot.name}
                    fallbackSubtitle={spot.genre || undefined}
                    sizes="(max-width: 1024px) 100vw, 46vw"
                    className="card-img object-cover object-[50%_25%] transition duration-700 group-hover:scale-[1.04]"
                  />
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 origin-left scale-x-0 bg-molten transition-transform duration-500 group-hover:scale-x-100" />
                </Link>
              </Reveal>
              <Reveal delay={120} className="min-w-0">
                {spot.genre ? <p className="caps text-[12px] text-white/80 sm:text-[13px]">{spot.genre}</p> : null}
                <h3 className="display type-page mt-3 break-words">
                  <Tall>{spot.name}</Tall>
                </h3>
                {spot.bio ? (
                  <p className="mt-7 max-w-xl text-[19px] leading-[1.6] text-white/85 sm:text-[21px]">{spot.bio}</p>
                ) : null}
                {spotLatest ? (
                  <p className="caps mt-7 text-[13px] text-white/75">
                    Latest: <span className="font-semibold text-white">{spotLatest.title}</span>
                    {spotLatest.releaseDate ? ` · ${spotLatest.releaseDate}` : ""}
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

      {/* 04 — CURATED ARTISTS (never the full roster) */}
      {s.show_all_artists && curated.length > 0 ? (
        <section aria-labelledby="curated-artists-title" className="border-b border-white/10">
          <div className={`${shell} section-pad`}>
            <SectionHead
              index={idx()}
              eyebrow="Selected artists"
              title="On the label"
              id="curated-artists-title"
              link={{ href: "/artists", label: "View all artists" }}
            />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              {curated.map((artist, i) => {
                const own = releasesFor(artist, releases);
                const latestForArtist = outReleases(own, now)[0] ?? own[0];
                return (
                  <Reveal key={artist.slug} delay={i * 70} className={i === 0 ? "col-span-2 lg:col-span-1" : undefined}>
                    <ArtistCard
                      artist={artist}
                      latestRelease={latestForArtist?.title}
                      sizes={i === 0 ? "(max-width: 1024px) 100vw, 20vw" : "(max-width: 640px) 50vw, 20vw"}
                    />
                  </Reveal>
                );
              })}
            </div>
            <p className="mt-8 max-w-2xl text-[15px] leading-7 text-white/70">
              A rotating selection from the roster. The complete public roster, with search and genre filters,
              lives on the Artists page.
            </p>
          </div>
        </section>
      ) : null}

      {/* 05 — SHOP */}
      <MerchSection index={idx()} />

      {/* 06 — NEWS, kept in proportion */}
      {news.length > 0 ? (
        <section aria-labelledby="home-news-title" className="border-b border-white/10">
          <div className={`${shell} section-pad`}>
            <SectionHead
              index={idx()}
              eyebrow={newsIsCurrent ? "Announcements" : "From the archive"}
              title="News"
              id="home-news-title"
              link={{ href: "/news", label: "All news" }}
            />
            <div className="divide-y divide-white/12 border-y border-white/12">
              {news.slice(0, 3).map((item) => (
                <article key={item.slug} className="grid gap-3 py-6 sm:grid-cols-[170px_minmax(0,1fr)_auto] sm:items-center sm:gap-8">
                  <p className="caps text-[11px] text-white/70">
                    {item.category} · {item.date}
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

      {/* 07 — THE LABEL */}
      {s.show_label ? (
        <section className="relative overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(255,61,46,0.3),transparent_60%)]" />
          <div className={`section-pad relative text-center ${shell}`}>
            <Reveal>
              <p className="caps text-[12px] tracking-[0.3em] text-white/60">Innovate. Inspire. Amplify.</p>
              <p className="caps mt-4 text-[13px] text-white/85">{s.label_eyebrow}</p>
              <p className="display mx-auto mt-6 max-w-5xl text-[2.9rem] sm:text-[4.6rem] lg:text-[6.2rem]">
                {cleanCopy(s.label_text)}
                {s.tagline ? (
                  <>
                    {" "}
                    <span className="text-white underline decoration-molten decoration-4 underline-offset-8">
                      {cleanCopy(s.tagline)}
                    </span>
                  </>
                ) : null}
              </p>
              <dl className="mx-auto mt-12 grid max-w-2xl grid-cols-2 divide-x divide-white/15 border-y border-white/15">
                <div className="px-4 py-6">
                  <dt className="caps text-[11px] text-white/70">Public roster</dt>
                  <dd className="display mt-2 text-5xl text-white">{currentArtists.length}</dd>
                </div>
                <div className="px-4 py-6">
                  <dt className="caps text-[11px] text-white/70">Releases listed</dt>
                  <dd className="display mt-2 text-5xl text-white">{releases.length}</dd>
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
              <Link href="/contact" className={line}>
                Contact
              </Link>
            </Reveal>
          </div>
        </section>
      ) : null}
    </>
  );
}
