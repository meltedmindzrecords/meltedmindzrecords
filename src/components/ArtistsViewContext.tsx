"use client";

import { createContext, useContext, useState } from "react";

import type { Artist } from "@/lib/content";

/**
 * Which roster the artists page is showing. Atlantic's roster header has
 * two tabs — "Artists" and "Legacy Artists" — that switch the grid in
 * place without changing the URL, and the "Select an Artist" box only
 * appears while the current roster is showing. The tabs live in the site
 * header (Navbar) while the grid lives in the artists page, so the view
 * state — and the roster itself, which the header's dropdown needs — is
 * shared here.
 *
 * Artists marked "Legacy artist" in /admin (is_legacy in the artists
 * table) show on the legacy view; until the first one is marked, the
 * legacy view is an honest empty state, never invented artists.
 */
export type ArtistsView = "artists" | "legacy";

type ArtistsViewContextValue = {
  view: ArtistsView;
  setView: (view: ArtistsView) => void;
  /** Current roster, for the header's "Select an Artist" dropdown. */
  artists: Artist[];
  setArtists: (artists: Artist[]) => void;
};

const ArtistsViewContext = createContext<ArtistsViewContextValue>({
  view: "artists",
  setView: () => {},
  artists: [],
  setArtists: () => {},
});

export function ArtistsViewProvider({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<ArtistsView>("artists");
  const [artists, setArtists] = useState<Artist[]>([]);
  return (
    <ArtistsViewContext.Provider value={{ view, setView, artists, setArtists }}>
      {children}
    </ArtistsViewContext.Provider>
  );
}

export function useArtistsView(): ArtistsViewContextValue {
  return useContext(ArtistsViewContext);
}
