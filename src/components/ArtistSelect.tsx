"use client";

import { useRouter } from "next/navigation";

import type { Artist } from "@/lib/content";

/**
 * Atlantic's "Select an Artist" filter bar: a full-width dark dropdown with
 * a thin grey rounded border and a filter icon at its right edge. Choosing
 * an artist jumps straight to their page.
 */
export default function ArtistSelect({ artists }: { artists: Artist[] }) {
  const router = useRouter();
  return (
    <div className="relative">
      <label htmlFor="select-artist" className="sr-only">
        Select an Artist
      </label>
      <select
        id="select-artist"
        defaultValue=""
        onChange={(e) => {
          if (e.target.value) router.push(`/artists/${e.target.value}`);
        }}
        className="w-full appearance-none rounded-lg border border-white/30 bg-zinc-950 px-4 py-3 pr-12 text-base text-white outline-none focus:border-white"
      >
        <option value="" disabled>
          Select an Artist
        </option>
        {artists.map((a) => (
          <option key={a.slug} value={a.slug}>
            {a.name}
          </option>
        ))}
      </select>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-white/70"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <line x1="4" y1="7" x2="20" y2="7" />
          <line x1="4" y1="12" x2="16" y2="12" />
          <line x1="4" y1="17" x2="12" y2="17" />
        </svg>
      </span>
    </div>
  );
}
