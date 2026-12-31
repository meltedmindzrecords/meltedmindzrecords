import type { Metadata } from "next";

import ArtistGrid from "@/components/ArtistGrid";
import { getArtists, getReleases, outReleases, releasesFor } from "@/lib/content";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Artists",
  alternates: { canonical: "/artists" },
  description: "The Melted Mindz Records roster: artists, genres and latest releases.",
};

export default async function ArtistsPage() {
  const [artists, releases] = await Promise.all([getArtists(), getReleases()]);
  const sortedArtists = [...artists].sort((a, b) =>
    a.name.trim().localeCompare(b.name.trim(), "en", { sensitivity: "base", numeric: true }),
  );
  const currentArtists = sortedArtists.filter((a) => !a.isLegacy);
  const legacyArtists = sortedArtists.filter((a) => a.isLegacy);
  const latestBySlug: Record<string, string> = {};
  for (const artist of sortedArtists) {
    const own = releasesFor(artist, releases);
    const latest = outReleases(own)[0] ?? own[0];
    if (latest) latestBySlug[artist.slug] = latest.title;
  }

  return (
    <div className="shell pb-24 pt-28 sm:pt-36">
      <p className="caps text-[12px] text-white/80 sm:text-[13px]">Melted Mindz Records</p>
      <h1 className="display type-page mt-4">Artists</h1>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-white/12 pt-8">
        <p className="lede max-w-2xl">
          The complete public Melted Mindz Records roster. Search by name or filter by genre, then
          open an artist for their music, links and latest release.
        </p>
        <p className="caps flex items-center gap-2.5 border border-white/20 px-5 py-3 text-[12px] text-white/85"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-molten" />
          {currentArtists.length} {currentArtists.length === 1 ? "artist" : "artists"}
        </p>
      </div>
      <div className="mt-12">
        <ArtistGrid artists={currentArtists} legacyArtists={legacyArtists} latestBySlug={latestBySlug} />
      </div>
    </div>
  );
}
