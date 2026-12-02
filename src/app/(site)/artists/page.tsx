import type { Metadata } from "next";

import ArtistCard from "@/components/ArtistCard";
import Reveal from "@/components/Reveal";
import { getArtists } from "@/lib/content";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Artists",
  description: "The Melted Mindz Records roster.",
};

export default async function ArtistsPage() {
  const artists = await getArtists();
  const sortedArtists = [...artists].sort((a, b) =>
    a.name.trim().localeCompare(b.name.trim(), "en", { sensitivity: "base", numeric: true }),
  );

  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-24 pt-28 sm:px-10 sm:pt-36">
      {/* Atlantic-style header: small and left-aligned, the grid does the talking. */}
      <header>
        <p className="rise caps text-[12px] text-molten sm:text-[13px]">The roster</p>
        <h1 className="display mt-3 text-[4.5rem] leading-[0.9] sm:text-[7rem] lg:text-[9rem]">
          <span className="rise block" style={{ ["--d" as string]: "100ms" }}>
            Artists
          </span>
        </h1>
        <p className="mt-5 max-w-xl text-[17px] leading-8 text-white/70">
          The Melted Mindz Records roster.
        </p>
      </header>

      {/* Atlantic-style roster: one dense grid of square photos, alphabetical,
          name set over each photo. No letter sections, no ticker. */}
      <div className="mt-12 grid grid-cols-2 gap-2 sm:mt-16 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {sortedArtists.map((artist, i) => (
          <Reveal key={artist.slug} delay={(i % 4) * 90}>
            <ArtistCard
              artist={artist}
              priority={i < 2}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          </Reveal>
        ))}
      </div>
    </div>
  );
}
