"use client";

import { useEffect, useMemo, useState } from "react";

import ArtistCard from "@/components/ArtistCard";
import { useArtistsView } from "@/components/ArtistsViewContext";
import type { Artist } from "@/lib/content";

/**
 * Roster grid with search and genre filter. The header tabs still switch
 * between the current roster and legacy artists; until an artist is marked
 * legacy that view is an honest empty state. No mailing-list block here:
 * the footer carries the one newsletter form.
 */
export default function ArtistGrid({
  artists,
  legacyArtists = [],
  latestBySlug = {},
  searchable = true,
}: {
  artists: Artist[];
  legacyArtists?: Artist[];
  latestBySlug?: Record<string, string>;
  searchable?: boolean;
}) {
  const { view, setView, setArtists } = useArtistsView();
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All genres");
  const active = view === "legacy" ? legacyArtists : artists;

  useEffect(() => { setArtists(artists); }, [artists, setArtists]);
  useEffect(() => { setView("artists"); }, [setView]);

  const genres = useMemo(
    () => ["All genres", ...Array.from(new Set(active.map((a) => a.genre).filter(Boolean))).sort()],
    [active],
  );
  const shown = active.filter((a) => {
    const matchesQuery = !query.trim() || `${a.name} ${a.genre}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesQuery && (genre === "All genres" || a.genre === genre);
  });

  if (view === "legacy" && legacyArtists.length === 0) {
    return (
      <div className="border border-white/15 px-6 py-16 text-center">
        <p className="text-xl text-white/80">No legacy artists yet.</p>
        <button type="button" onClick={() => setView("artists")} className="caps mt-6 inline-flex min-h-11 items-center bg-white px-6 py-3 text-[13px] text-black transition hover:bg-molten">
          View current roster
        </button>
      </div>
    );
  }

  return (
    <div>
      {searchable && active.length > 4 && (
        <div className="mb-12 flex flex-col gap-3 border border-white/12 bg-white/[0.03] p-3 sm:flex-row sm:items-center sm:p-4">
          <label className="sr-only" htmlFor="artist-search">Search artists</label>
          <input id="artist-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search artists" className="min-h-12 w-full border border-white/30 bg-white/[0.04] px-4 py-3 text-base text-white outline-none placeholder:text-white/60 focus:border-white sm:max-w-sm" />
          {genres.length > 2 && (
            <>
              <label className="sr-only" htmlFor="artist-genre">Filter by genre</label>
              <select id="artist-genre" value={genre} onChange={(e) => setGenre(e.target.value)} className="min-h-12 border border-white/30 bg-black px-4 py-3 text-base text-white outline-none focus:border-white">
                {genres.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </>
          )}
          <p className="caps text-[12px] text-white/70" role="status">{shown.length} {shown.length === 1 ? "artist" : "artists"}</p>
        </div>
      )}
      {shown.length === 0 ? (
        <div className="border border-white/15 px-6 py-16 text-center">
          <p className="text-xl text-white/80">No artists match that search.</p>
          <button type="button" onClick={() => { setQuery(""); setGenre("All genres"); }} className="caps mt-6 inline-flex min-h-11 items-center border border-white px-6 py-3 text-[13px] text-white transition hover:bg-white hover:text-black">
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((artist, i) => (
            <ArtistCard key={artist.slug} artist={artist} latestRelease={latestBySlug[artist.slug]} priority={i < 4} />
          ))}
        </div>
      )}
    </div>
  );
}
