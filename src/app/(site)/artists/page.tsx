import type { Metadata } from "next";

import ArtistGrid from "@/components/ArtistGrid";
import ArtistSelect from "@/components/ArtistSelect";
import { getArtists } from "@/lib/content";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Artists",
  description: "The Melted Mindz Records roster.",
};

/**
 * Atlantic-style roster: a 6-column grid of exact square photos with the
 * artist name centred on each one, a "Select an Artist" filter bar, a
 * mailing-list block in the grid flow, and "+ Load More". No hover effect
 * and no entrance animation — Atlantic has neither (verified by browser
 * observation).
 */
export default async function ArtistsPage() {
  const artists = await getArtists();
  const sortedArtists = [...artists].sort((a, b) =>
    a.name.trim().localeCompare(b.name.trim(), "en", { sensitivity: "base", numeric: true }),
  );

  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-24 pt-28 sm:px-10 sm:pt-36">
      <h1 className="text-5xl font-extrabold text-white sm:text-6xl">Artists</h1>
      <div className="mt-8">
        <ArtistSelect artists={sortedArtists} />
      </div>
      <div className="mt-10">
        <ArtistGrid
          artists={sortedArtists}
          mailingTitle="Join Our Mailing List To Hear The Latest From All Our Artists"
        />
      </div>
    </div>
  );
}
