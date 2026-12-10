"use client";

import { useEffect, useState } from "react";

import ArtistCard from "@/components/ArtistCard";
import { useArtistsView } from "@/components/ArtistsViewContext";
import MailingListForm from "@/components/MailingListForm";
import type { Artist } from "@/lib/content";

const BATCH_SIZE = 24;

/**
 * Atlantic-style square-card grid: 6 columns of 13.75vw with 1.2875vw
 * column gaps and 1.6667vw row gaps, centred in 88.9375vw (2 columns
 * below 1024px, like Atlantic). Shows the first batch of 24, then "Load
 * More" appends the next batch in place with no page reload. The
 * mailing-list block sits below the whole roster — Atlantic's
 * #block-artistpagemlist comes after the grid closes, so the rows stay
 * full 6-across and the mailing list never interrupts them. Cards tilt
 * and shimmer on hover (see ArtistCard and globals.css); no entrance
 * animation.
 *
 * The roster header (Navbar) holds the "Artists" / "Legacy Artists" tabs,
 * which switch the grid in place via shared view state. Artists marked
 * "Legacy artist" in /admin (is_legacy in the artists table) show on the
 * legacy tab; everyone else shows on the main roster. Until the first
 * artist is marked legacy, the legacy view is an honest empty state —
 * never invented artists. The grid also shares the current roster with
 * the header so the header's "Select an Artist" dropdown can list it,
 * and resets to the current roster whenever the page loads.
 */
export default function ArtistGrid({
  artists,
  legacyArtists = [],
  mailingTitle,
}: {
  artists: Artist[];
  /** Artists marked legacy in /admin; shown on the "Legacy Artists" tab. */
  legacyArtists?: Artist[];
  /** When set, the mailing-list block is rendered below the roster. */
  mailingTitle?: string;
}) {
  const { view, setView, setArtists } = useArtistsView();
  const [visible, setVisible] = useState(BATCH_SIZE);
  const active = view === "legacy" ? legacyArtists : artists;
  const shown = active.slice(0, visible);
  const hasMore = visible < active.length;

  // Share the current roster with the header's "Select an Artist" dropdown.
  useEffect(() => {
    setArtists(artists);
  }, [artists, setArtists]);

  // The roster page always loads on the current artists, like Atlantic.
  useEffect(() => {
    setView("artists");
  }, [setView]);

  // Switching tabs starts back at the first batch.
  useEffect(() => {
    setVisible(BATCH_SIZE);
  }, [view]);

  if (view === "legacy" && legacyArtists.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="text-xl text-white/70">No legacy artists yet.</p>
      </div>
    );
  }

  return (
    <div className="artist-roster">
      <div className="artist-roster-grid">
        {shown.map((artist, i) => (
          <ArtistCard key={artist.slug} artist={artist} priority={i < 6} />
        ))}
      </div>
      {hasMore && (
        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={() => setVisible((v) => v + BATCH_SIZE)}
            className="text-lg font-bold text-white hover:underline"
          >
            Load More
          </button>
        </div>
      )}
      {mailingTitle && (
        <div className="mt-16">
          <MailingListForm title={mailingTitle} />
        </div>
      )}
    </div>
  );
}
