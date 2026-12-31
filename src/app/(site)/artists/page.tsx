import type { Metadata } from "next";
import Link from "next/link";

import RosterWall, { type WallArtist } from "@/components/RosterWall";
import {
  getArtists,
  getReleases,
  listenLink,
  outReleases,
  realCover,
  releasesFor,
} from "@/lib/content";
import { getSettings } from "@/lib/settings";

// Content is edited in Supabase; refresh at most once a minute.
// Genre / search / legacy filtering is server-side via searchParams,
// so it works with no client JavaScript.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Artists",
  alternates: { canonical: "/artists" },
  description: "The Melted Mindz Records roster: artists, genres and latest releases.",
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

/**
 * ② Artists, verbatim Rebellion structure: paper, centred title low
 * in the first viewport, mono text-link genre filter and underline
 * search, then the roster grid only -- graded tiles opening the
 * tilted artist panel, plus the demo tile. No standalone artist
 * pages and no index underneath. Legacy artists are a mono toggle
 * (?view=legacy), not a second page.
 */
export default async function ArtistsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const [artists, releases, settings] = await Promise.all([
    getArtists(),
    getReleases(),
    getSettings(),
  ]);
  // Server component: request time decides the latest out release.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  const sortedArtists = [...artists].sort((a, b) =>
    a.name.trim().localeCompare(b.name.trim(), "en", { sensitivity: "base", numeric: true }),
  );
  const currentArtists = sortedArtists.filter((a) => !a.isLegacy);
  const legacyArtists = sortedArtists.filter((a) => a.isLegacy);
  const viewLegacy = first(params.view) === "legacy" && legacyArtists.length > 0;
  const base = viewLegacy ? legacyArtists : currentArtists;

  const genres = [...new Set(base.map((a) => a.genre.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "en", { sensitivity: "base" }),
  );
  const requestedGenre = first(params.genre);
  const activeGenre =
    genres.find((g) => g.toLowerCase() === requestedGenre.toLowerCase()) ?? null;
  const query = first(params.q);
  const needle = query.toLowerCase();

  const filtered = base.filter((artist) => {
    if (activeGenre && artist.genre.trim() !== activeGenre) return false;
    if (needle && !`${artist.name} ${artist.genre}`.toLowerCase().includes(needle)) return false;
    return true;
  });
  const isFiltered = Boolean(activeGenre || query);

  // Roster wall tiles + slide-over panel data, built exactly as home.
  const wallArtists: WallArtist[] = filtered.map((artist) => {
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
        ? [latestForArtist.releaseDate].filter(Boolean).join(" · ") ||
          null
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

  const hrefFor = (next: { genre?: string | null; q?: string; view?: string | null }) => {
    const search = new URLSearchParams();
    const view = next.view === undefined ? (viewLegacy ? "legacy" : null) : next.view;
    const genre = next.genre === undefined ? activeGenre : next.genre;
    const q = next.q === undefined ? query : next.q;
    if (view) search.set("view", view);
    if (genre) search.set("genre", genre);
    if (q) search.set("q", q);
    const suffix = search.toString();
    return suffix ? `/artists?${suffix}` : "/artists";
  };

  const filterLink =
    "mono inline-flex min-h-11 items-center text-[11px] uppercase tracking-[0.16em] transition hover:opacity-100";

  return (
    <div className="paper">
      <div className="shell pb-32 pt-[18vh] sm:pt-[20vh] lg:pt-[22vh]">
        <p className="mono text-center text-[11px] uppercase tracking-[0.22em] opacity-70">
          Melted Mindz Records · The roster
        </p>
        <h1 className="grotesk mt-6 text-center text-[3rem] sm:text-[4rem]">
          <span aria-hidden="true" className="mono mr-4 align-middle text-[1.2rem]">
            ②
          </span>
          Artists
        </h1>
        <p className="mx-auto mt-8 max-w-2xl text-center text-[15px] leading-7 opacity-75">
          The complete public Melted Mindz Records roster. Search by name or filter by genre, then
          open an artist for their music, links and latest release.
        </p>
        <p className="mono mt-8 text-center text-[11px] uppercase tracking-[0.16em] opacity-60">
          {viewLegacy ? "Legacy artists" : "Current roster"} · {filtered.length}
          {isFiltered ? ` of ${base.length}` : ""}{" "}
          {filtered.length === 1 ? "artist" : "artists"}
        </p>

        {/* Genre filter (mono text links, bullet = active), legacy
            toggle and underline search. All plain links / a GET form. */}
        <div className="mt-16 flex flex-wrap items-end justify-between gap-x-10 gap-y-6 lg:mt-24">
          <nav aria-label="Filter artists by genre" className="flex flex-wrap items-center gap-x-6">
            <Link
              href={hrefFor({ genre: null })}
              aria-current={!activeGenre ? "true" : undefined}
              className={`${filterLink} ${!activeGenre ? "opacity-100 underline underline-offset-4" : "opacity-55"}`}
            >
              {!activeGenre ? <span aria-hidden="true">•&nbsp;</span> : null}
              All
            </Link>
            {genres.map((genre) => (
              <Link
                key={genre}
                href={hrefFor({ genre })}
                aria-current={activeGenre === genre ? "true" : undefined}
                className={`${filterLink} ${activeGenre === genre ? "opacity-100 underline underline-offset-4" : "opacity-55"}`}
              >
                {activeGenre === genre ? <span aria-hidden="true">•&nbsp;</span> : null}
                {genre}
              </Link>
            ))}
          </nav>

          <div className="flex flex-wrap items-end gap-x-10 gap-y-6">
            {legacyArtists.length > 0 ? (
              <nav aria-label="Current or legacy artists" className="flex items-center gap-x-6">
                <Link
                  href="/artists"
                  aria-current={!viewLegacy ? "true" : undefined}
                  className={`${filterLink} ${!viewLegacy ? "opacity-100 underline underline-offset-4" : "opacity-55"}`}
                >
                  {!viewLegacy ? <span aria-hidden="true">•&nbsp;</span> : null}
                  Current
                </Link>
                <Link
                  href="/artists?view=legacy"
                  aria-current={viewLegacy ? "true" : undefined}
                  className={`${filterLink} ${viewLegacy ? "opacity-100 underline underline-offset-4" : "opacity-55"}`}
                >
                  {viewLegacy ? <span aria-hidden="true">•&nbsp;</span> : null}
                  Legacy
                </Link>
              </nav>
            ) : null}

            <form action="/artists" method="get" role="search" className="flex items-end gap-4">
              {viewLegacy ? <input type="hidden" name="view" value="legacy" /> : null}
              {activeGenre ? <input type="hidden" name="genre" value={activeGenre} /> : null}
              <label htmlFor="artist-search" className="sr-only">
                Search artists
              </label>
              <input
                id="artist-search"
                name="q"
                type="search"
                defaultValue={query}
                placeholder="Search artists"
                autoComplete="off"
                className="mono w-44 border-0 border-b border-current/35 bg-transparent pb-2 text-[11px] uppercase tracking-[0.16em] outline-none transition placeholder:opacity-50 focus:border-current sm:w-56"
              />
              <button type="submit" className={`${filterLink} opacity-80 underline underline-offset-4`}>
                Search
              </button>
              {isFiltered ? (
                <Link href={hrefFor({ genre: null, q: "" })} className={`${filterLink} opacity-55`}>
                  Clear
                </Link>
              ) : null}
            </form>
          </div>
        </div>

        <div className="mt-12 lg:mt-16">
          {filtered.length > 0 ? (
            <RosterWall
              artists={wallArtists}
              demoUrl={!viewLegacy && !isFiltered ? settings.demo_url : undefined}
            />
          ) : (
            <p className="border border-current/20 px-6 py-14 text-center text-lg opacity-80">
              {base.length === 0
                ? "The roster is being updated. Artists will appear here as they are published."
                : "No artists match that search. "}
              {base.length > 0 ? (
                <Link href={hrefFor({ genre: null, q: "" })} className="underline underline-offset-4">
                  Clear the filter
                </Link>
              ) : null}
            </p>
          )}
        </div>

      </div>
    </div>
  );
}
