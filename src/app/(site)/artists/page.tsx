import type { Metadata } from "next";

import ArtistGrid from "@/components/ArtistGrid";
import { getArtists } from "@/lib/content";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Artists",
  description: "The Melted Mindz Records roster.",
};

/**
 * Atlantic-style roster: a 6-column grid of exact square photos (13.75vw
 * columns, 1.2875vw / 1.6667vw gaps, centred in 88.9375vw) with the
 * artist name centred on each one, a mailing-list block in the grid flow,
 * and "+ Load More". The "Artists" / "Legacy Artists" tabs and the
 * "Select an Artist" dropdown live in the site header (Navbar), not on
 * this page — Atlantic has no page heading and no separate filter row;
 * the grid starts at once below the header.
 */
export default async function ArtistsPage() {
  const artists = await getArtists();
  const sortedArtists = [...artists].sort((a, b) =>
    a.name.trim().localeCompare(b.name.trim(), "en", { sensitivity: "base", numeric: true }),
  );

  const currentArtists = sortedArtists.filter((a) => !a.isLegacy);
  const legacyArtists = sortedArtists.filter((a) => a.isLegacy);

  return (
    <div className="pb-24 pt-20 sm:pt-24">
      <ArtistGrid
        artists={currentArtists}
        legacyArtists={legacyArtists}
        mailingTitle="Join Our Mailing List To Hear The Latest From All Our Artists"
      />
    </div>
  );
}
