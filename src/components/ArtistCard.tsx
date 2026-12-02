import Image from "next/image";
import Link from "next/link";

import type { Artist } from "@/lib/content";
import { isOptimizable } from "@/lib/content";

/**
 * Atlantic-style roster tile: the photo itself is the card, with the artist
 * name centred on it. On hover the whole card rotates counterclockwise and
 * enlarges slightly — a tilted, lifted card whose corners overlap its
 * neighbours — while the name fades out and the dark overlay lightens a
 * little. The effect completes in under a second and holds steady while
 * hovered. No entrance animation and no motion when not hovering.
 */
export default function ArtistCard({
  artist,
  priority = false,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 17vw",
}: {
  artist: Artist;
  priority?: boolean;
  sizes?: string;
}) {
  const hasImage = Boolean(artist.image);
  return (
    <Link
      href={`/artists/${artist.slug}`}
      aria-label={artist.name}
      className="group relative block aspect-square overflow-hidden bg-black transition-transform duration-700 ease-out hover:z-10 hover:rotate-[-8deg] hover:scale-[1.06]"
    >
      {hasImage && (
        <Image
          src={artist.image}
          alt=""
          fill
          priority={priority}
          sizes={sizes}
          className="object-cover object-[50%_25%]"
          unoptimized={!isOptimizable(artist.image)}
        />
      )}
      {/* Dim the photo so the centred white name stays legible; lightens on hover. */}
      {hasImage && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-black/40 transition-colors duration-700 group-hover:bg-black/20"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center p-4 pt-6 text-center transition-opacity duration-700 group-hover:opacity-0"
      >
        <span className="text-[1.5rem] font-bold leading-[1.15] text-white sm:text-[1.75rem]">
          {artist.name}
        </span>
      </div>
    </Link>
  );
}
