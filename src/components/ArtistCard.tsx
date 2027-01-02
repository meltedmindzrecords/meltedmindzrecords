import Link from "next/link";

import SafeImage from "@/components/SafeImage";
import Tall from "@/components/Tall";
import type { Artist } from "@/lib/content";

/**
 * Roster tile: portrait press photo, name and genre in a legible gradient
 * at the foot of the card (never centred over the artist's face), and the
 * latest release when the page supplies one.
 */
export default function ArtistCard({
  artist,
  latestRelease,
  priority = false,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw",
}: {
  artist: Artist;
  latestRelease?: string | null;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <Link
      href={`/artists/${artist.slug}`}
      aria-label={`${artist.name}${artist.genre ? `, ${artist.genre}` : ""}`}
      className="card-lift group relative block aspect-[4/5] overflow-hidden bg-zinc-950 ring-1 ring-white/10 transition hover:ring-molten/70 focus-visible:ring-2 focus-visible:ring-molten"
    >
      <SafeImage
        src={artist.image}
        alt=""
        fallbackTitle={artist.name}
        fallbackSubtitle={artist.genre || undefined}
        sizes={sizes}
        priority={priority}
        className="tile-grade object-cover object-[50%_25%] transition duration-700 group-hover:scale-[1.05]"
      />
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black via-black/70 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
        <span className="display type-card block break-words text-[#ffffff]">
          <Tall>{artist.name}</Tall>
        </span>
        {artist.genre ? <span className="mono mt-2 block text-[11px] uppercase tracking-[0.14em] text-[rgba(255,255,255,0.85)]">{artist.genre}</span> : null}
        {latestRelease ? (
          <span className="mt-2 block truncate text-[13px] text-[rgba(255,255,255,0.88)]">
            Latest: <span className="font-semibold text-[#ffffff]">{latestRelease}</span>
          </span>
        ) : null}
      </span>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-24 bg-[radial-gradient(ellipse_at_50%_120%,rgba(255,61,46,0.55),transparent_70%)] opacity-0 transition duration-500 group-hover:opacity-100 group-focus-visible:opacity-100" />
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-molten transition-transform duration-500 group-hover:scale-x-100" />
    </Link>
  );
}
