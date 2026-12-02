import Image from "next/image";
import Link from "next/link";

import type { Artist } from "@/lib/content";
import { isOptimizable } from "@/lib/content";

/**
 * Atlantic-style roster tile: the photo itself is the card, with the artist
 * name centred on it. On hover the whole card becomes a parallelogram —
 * rotate(-6deg) + skewX(6deg), pivoting around its right edge with a small
 * leftward shift, so the left edge swings out while the right edge stays
 * put and the card overlaps its neighbours. The name rotates with the card
 * (it sits inside the transformed element) and shimmers: at wide desktop
 * widths it dims to a faint grey while a bright-white band ~3–4 letters
 * wide travels right-to-left across the text, repeating while hovered
 * (~1.5s per pass). The name never disappears; it returns to solid white
 * when the pointer leaves. The dark overlay does not change. The transform
 * takes ~800ms and holds steady while hovered. No entrance animation and
 * no motion when not hovering.
 *
 * Name size is 20px mobile / 22px desktop: at 28px the longest name,
 * "Okay Boomhauer" (~228px wide), wrapped to two lines in the ~201px of
 * text width a ~233px card leaves after its 16px side padding, and the
 * two-line block read as oversized. At 22px it is ~180px wide and fits on
 * one line with room to spare.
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
      className="group relative block aspect-square origin-right overflow-hidden bg-black transition-transform duration-[800ms] ease-out hover:z-10 hover:-translate-x-[10.6%] hover:rotate-[-6deg] hover:skew-x-[6deg]"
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
      {/* Dim the photo so the centred white name stays legible. Unchanged on hover. */}
      {hasImage && (
        <div aria-hidden="true" className="absolute inset-0 bg-black/40" />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center p-4 pt-6 text-center"
      >
        <span className="artist-name-shimmer text-[1.25rem] font-bold leading-[1.15] text-white sm:text-[1.375rem]">
          {artist.name}
        </span>
      </div>
    </Link>
  );
}
