import Image from "next/image";
import Link from "next/link";

import type { Artist } from "@/lib/content";
import { isOptimizable } from "@/lib/content";

/**
 * Atlantic-style roster tile: the photo itself is the card, with the artist
 * name centred on it. Atlantic has no hover effect and no entrance animation
 * (verified by browser observation), so this card has neither — the cursor
 * simply becomes a pointer, since the whole card is a link.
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
      className="relative block aspect-square overflow-hidden bg-black"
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
      {/* Dim the photo so the centred white name stays legible. */}
      {hasImage && <div aria-hidden="true" className="absolute inset-0 bg-black/40" />}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center p-4 pt-6 text-center"
      >
        <span className="text-[1.5rem] font-bold leading-[1.15] text-white sm:text-[1.75rem]">
          {artist.name}
        </span>
      </div>
    </Link>
  );
}
