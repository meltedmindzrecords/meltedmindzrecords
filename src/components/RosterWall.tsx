"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import SafeImage from "@/components/SafeImage";
import { LinkIcon } from "@/components/Icons";
/**
 * Roster grid: 4 columns, enormous gutters, 1:1 cells, filled-square
 * crop marks, mono name below-left. Hover: 12px black inset frame,
 * filled squares, white SEE MORE. Tap opens the black artist sheet
 * tilted -1.5deg: photo 395x610 at x35 y175, ARTIST mono 14 at
 * x510 y165, label at x1220, name 28 light at y340, bio mono
 * uppercase 13/1.35 w650, 20px icons, BACK 75x30 at x1260 y745
 * (desktop 1920 reference; fluid below, stacked on mobile).
 */
export type WallArtist = {
  slug: string;
  name: string;
  bio: string;
  image: string;
  hasPhoto: boolean;
  links: { label: string; href: string }[];
};
export default function RosterWall({ artists }: { artists: WallArtist[] }) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const tileRefs = useRef(new Map<string, HTMLButtonElement>());
  const open = artists.find((a) => a.slug === openSlug) ?? null;
  const close = useCallback(() => {
    setOpenSlug((slug) => {
      if (slug) tileRefs.current.get(slug)?.focus();
      return null;
    });
  }, []);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close(); return; }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", onKey); };
  }, [open, close]);
  if (artists.length === 0) {
    return <p className="py-14 text-center text-lg opacity-80">The roster is being updated.</p>;
  }
  const panelLinks = open
    ? open.links.length > 0
      ? open.links
      : [{ label: "Instagram", href: "https://www.instagram.com/meltedmindzhq" }]
    : [];
  return (
    <>
      <ul className="roster-grid">
        {artists.map((artist, i) => (
          <li key={artist.slug}>
            <button
              type="button"
              ref={(el) => { if (el) tileRefs.current.set(artist.slug, el); else tileRefs.current.delete(artist.slug); }}
              onClick={() => setOpenSlug(artist.slug)}
              aria-haspopup="dialog"
              aria-label={`${artist.name} — open artist panel`}
              className="roster-tile group"
            >
              <span className="crop-marks">
                <i aria-hidden="true" className="crop-square crop-square--tl" />
                <i aria-hidden="true" className="crop-square crop-square--tr" />
                <i aria-hidden="true" className="crop-square crop-square--bl" />
                <i aria-hidden="true" className="crop-square crop-square--br" />
                <span className="tile-frame">
                  <span className="tile-photo">
                    <SafeImage src={artist.hasPhoto ? artist.image : null} alt="" fallbackTitle={artist.name} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw" priority={i < 4} className="object-cover object-[50%_25%]" />
                    <span className="tile-see-more mono">See more</span>
                  </span>
                </span>
              </span>
              <span className="roster-name mono">{artist.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {open ? (
        <div className="artist-panel-wrap" role="presentation">
          <button type="button" aria-label={`Close ${open.name} panel`} onClick={close} className="artist-panel-scrim" />
          <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="artist-panel-name" className="artist-sheet">
            <div className="artist-sheet-photo">
              <SafeImage src={open.hasPhoto ? open.image : null} alt={open.name} fallbackTitle={open.name} sizes="(max-width: 1024px) 100vw, 395px" className="object-cover object-[50%_25%]" />
            </div>
            <p className="artist-sheet-eyebrow mono">Artist</p>
            <p className="artist-sheet-label grotesk">Melted Mindz Records</p>
            <h3 id="artist-panel-name" className="artist-sheet-name grotesk">{open.name}</h3>
            <p className="artist-sheet-bio mono">
              {open.bio || `${open.name} is on the Melted Mindz Records roster.`}
            </p>
            <p className="artist-sheet-icons">
              {panelLinks.map((link) => (
                <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${open.name} on ${link.label}`} className="artist-sheet-icon">
                  <LinkIcon label={link.label} className="h-5 w-5" />
                </a>
              ))}
            </p>
            <button ref={closeRef} type="button" onClick={close} className="artist-sheet-back mono">
              Back
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
