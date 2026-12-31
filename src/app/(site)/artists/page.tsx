import type { Metadata } from "next";
import Link from "next/link";

import ArtistGrid from "@/components/ArtistGrid";
import SectionHead from "@/components/SectionHead";
import Tall from "@/components/Tall";
import { getArtists, getReleases, outReleases, releasesFor } from "@/lib/content";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Artists",
  alternates: { canonical: "/artists" },
  description: "The Melted Mindz Records roster: artists, genres and latest releases.",
};

/**
 * The roster, two ways in (Directions A/B): the graded tile wall with
 * search and genre filter first, then the A-Z editorial index --
 * name, genre, latest release, catalogue count -- for industry
 * visitors who scan lists, not photos. Legacy tab behaviour in the
 * header is unchanged (ArtistGrid owns it).
 */
export default async function ArtistsPage() {
  const [artists, releases] = await Promise.all([getArtists(), getReleases()]);
  const sortedArtists = [...artists].sort((a, b) =>
    a.name.trim().localeCompare(b.name.trim(), "en", { sensitivity: "base", numeric: true }),
  );
  const currentArtists = sortedArtists.filter((a) => !a.isLegacy);
  const legacyArtists = sortedArtists.filter((a) => a.isLegacy);
  const latestBySlug: Record<string, string> = {};
  const countBySlug: Record<string, number> = {};
  for (const artist of sortedArtists) {
    const own = releasesFor(artist, releases);
    countBySlug[artist.slug] = own.length;
    const latest = outReleases(own)[0] ?? own[0];
    if (latest) latestBySlug[artist.slug] = latest.title;
  }

  return (
    <div className="paper"><div className="shell pb-32 pt-32 sm:pt-44">
      <p className="mono text-[11px] uppercase tracking-[0.22em] text-white/75">
        Melted Mindz Records · The roster
      </p>
      <h1 className="grotesk mt-6 text-[3rem] sm:text-[4rem]"><span aria-hidden="true" className="mono mr-4 align-middle text-[1.2rem]">②</span>Artists</h1>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-white/12 pt-8">
        <p className="lede max-w-2xl">
          The complete public Melted Mindz Records roster. Search by name or filter by genre, then
          open an artist for their music, links and latest release.
        </p>
        <p className="mono flex items-center gap-2.5 border border-white/20 px-5 py-3 text-[11px] uppercase tracking-[0.16em] text-white/85">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-molten" />
          {currentArtists.length} {currentArtists.length === 1 ? "artist" : "artists"}
        </p>
      </div>
      <div className="mt-12">
        <ArtistGrid artists={currentArtists} legacyArtists={legacyArtists} latestBySlug={latestBySlug} />
      </div>

      {currentArtists.length > 0 ? (
        <section aria-labelledby="artists-index-title" className="pt-20 lg:pt-28">
          <SectionHead index="02" eyebrow="Index" title="A–Z" id="artists-index-title" />
          <ul className="divide-y divide-white/12 border-y border-white/12">
            {currentArtists.map((artist) => (
              <li key={artist.slug}>
                <Link
                  href={`/artists/${artist.slug}`}
                  className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 py-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:py-5"
                >
                  <span className="display break-words text-[2rem] leading-none text-white transition group-hover:text-molten sm:text-[2.6rem]">
                    <Tall>{artist.name}</Tall>
                  </span>
                  <span className="mono hidden text-[11px] uppercase tracking-[0.14em] text-white/65 sm:block">
                    {artist.genre || "—"}
                  </span>
                  <span className="mono hidden truncate text-[11px] uppercase tracking-[0.14em] text-white/65 sm:block">
                    {latestBySlug[artist.slug] ?? "No releases listed yet"}
                  </span>
                  <span className="mono text-[11px] text-white/55">
                    {countBySlug[artist.slug] ?? 0}{" "}
                    {(countBySlug[artist.slug] ?? 0) === 1 ? "release" : "releases"} →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
    </div>
  );
}
