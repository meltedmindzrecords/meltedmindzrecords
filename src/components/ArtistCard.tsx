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
      className="group relative block aspect-[4/5] overflow-hidden bg-zinc-900 ring-1 ring-white/10 transition hover:ring-white/40 focus-visible:ring-2 focus-visible:ring-white"
    >
      <SafeImage
        src={artist.image}
        alt=""
        fallbackTitle={artist.name}
        fallbackSubtitle={artist.genre || undefined}
        sizes={sizes}
        priority={priority}
        className="object-cover object-[50%_25%] transition duration-700 group-hover:scale-[1.05]"
      />
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black via-black/70 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
        <span className="display block break-words text-[1.7rem] leading-[0.95] text-white sm:text-[2.1rem]">
          <Tall>{artist.name}</Tall>
        </span>
        {artist.genre ? <span className="caps mt-2 block text-[11px] text-white/80">{artist.genre}</span> : null}
        {latestRelease ? (
          <span className="mt-2 block truncate text-[13px] text-white/85">
            Latest: <span className="font-semibold text-white">{latestRelease}</span>
          </span>
        ) : null}
      </span>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-molten transition-transform duration-500 group-hover:scale-x-100" />
    </Link>
  );
}
