import Image from "next/image";
import Link from "next/link";

import type { Artist } from "@/lib/content";
import { isOptimizable } from "@/lib/content";

/**
 * Atlantic-style roster tile: the photo itself is the card. On hover the
 * inner content wrapper (photo + name) slants to perspective(90vw)
 * skewX(12deg) skewY(-6deg) from the bottom-right corner, over a 1s
 * transition (the card container itself transitions in 0.3s) — no
 * rotate, no sideways shift — so the card becomes a parallelogram
 * overlapping its neighbours. The tilt and shimmer are off below
 * 1025px (Atlantic switches them off at small widths). The name
 * overlay covers the whole tile, centred, dimmed rgba(0, 0, 0, 0.5)
 * behind the name; the name itself is white, 1vw / 1.68vw line-height,
 * 1px letter-spacing, full width, centred (4.8vw / 6.4vw below 1024px).
 * The name slants with the card (it sits inside the transformed
 * element) and shimmers: above 1024px, on hover the name is
 * nearly invisible (color rgba(0, 0, 0, 0.1)) while a 50px-wide white
 * band sweeps left-to-right across the text, repeating every 2s while
 * hovered. The name returns to solid white when the pointer leaves.
 * No entrance animation and no motion when not hovering.
 */
export default function ArtistCard({
  artist,
  priority = false,
  sizes = "(max-width: 1024px) 50vw, 17vw",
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
      className="group artist-card relative block aspect-square bg-black hover:z-10"
    >
      {/* Inner content wrapper: this is the element that slants on hover
          (Atlantic's .views-field.views-field-nothing). It is already
          positioned (absolute), so Atlantic's hover `position: relative`
          needs no separate rule here. */}
      <div className="artist-card-tilt absolute inset-0">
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
        {/* Name overlay: covers the whole tile and dims it rgba(0, 0, 0, 0.5)
            behind the centred name. Unchanged on hover. */}
        <div
          aria-hidden="true"
          className="artist-name-overlay flex items-center justify-center p-4 text-center"
        >
          <span className="artist-name-shimmer">{artist.name}</span>
        </div>
      </div>
    </Link>
  );
}
