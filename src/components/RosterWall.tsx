"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import SafeImage from "@/components/SafeImage";
/**
 * Roster grid matching Rebellion: 4 columns, enormous gutters,
 * 1:1 cells, L crop marks, mono name below-left (name only — no
 * genre, no numbering, no demo tile). Hover: thick black frame,
 * image shrinks inside, outlined "See more". Tap opens the tilted
 * black artist sheet: portrait left, mono ARTIST eyebrow, name,
 * bio, streaming/social icons, label mark top-right, outlined
 * Back bottom-right. No latest-release block, no prev/next.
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
  return (
    <>
      <ul className="roster-grid grid grid-cols-2 gap-x-6 gap-y-14 sm:gap-x-10 lg:grid-cols-4 lg:gap-x-[7.5vw] lg:gap-y-[90px]">
        {artists.map((artist, i) => (
          <li key={artist.slug}>
            <button
              type="button"
              ref={(el) => { if (el) tileRefs.current.set(artist.slug, el); else tileRefs.current.delete(artist.slug); }}
              onClick={() => setOpenSlug(artist.slug)}
              aria-haspopup="dialog"
              aria-label={`${artist.name} — open artist panel`}
              className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-8"
            >
              <span className="crop-marks block">
                <span className="tile-frame relative block aspect-square overflow-hidden bg-[#161616]">
                  <span className="relative block h-full w-full overflow-hidden">
                    <SafeImage src={artist.hasPhoto ? artist.image : null} alt="" fallbackTitle={artist.name} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw" priority={i < 4} className="object-cover object-[50%_25%]" />
                    <span className="tile-see-more absolute inset-0 flex items-center justify-center">
                      <span className="mono border border-white px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.8)]">See more</span>
                    </span>
                  </span>
                </span>
              </span>
              <span className="mono mt-4 block text-[12px] uppercase tracking-[0.14em]">{artist.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {open ? (
        <div className="fixed inset-0 z-[80]" role="presentation">
          <button type="button" aria-label={`Close ${open.name} panel`} onClick={close} className="absolute inset-0 h-full w-full cursor-default bg-black/45" />
          <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="artist-panel-name" className="artist-sheet absolute inset-x-[2%] bottom-[-2%] top-[8%] overflow-y-auto bg-[#161616] text-[#fefefe] sm:inset-x-[4%] sm:top-[12%]">
            <div className="grid min-h-full gap-10 px-6 pb-28 pt-10 sm:px-12 sm:pt-14 lg:grid-cols-[28%_minmax(0,1fr)] lg:gap-[8%] lg:px-16">
              <div className="relative aspect-[3/4] max-w-sm overflow-hidden bg-zinc-900 lg:max-w-none">
                <SafeImage src={open.hasPhoto ? open.image : null} alt={open.name} fallbackTitle={open.name} sizes="(max-width: 1024px) 80vw, 28vw" className="object-cover object-[50%_25%]" />
              </div>
              <div className="min-w-0 pb-10 lg:pt-[18%]">
                <p className="mono flex items-center gap-x-4 text-[11px] uppercase tracking-[0.2em] text-white/60">
                  <span>Artist</span>
                  <span className="ml-auto hidden sm:inline">Melted Mindz Records</span>
                </p>
                <h3 id="artist-panel-name" className="grotesk mt-6 break-words text-[2.25rem] leading-[1.02] text-white">{open.name}</h3>
                {open.bio ? <p className="mt-8 max-w-xl text-[15px] leading-7 text-white/85">{open.bio}</p> : null}
                {open.links.length > 0 ? (
                  <p className="mono mt-10 flex flex-wrap gap-x-6 gap-y-3 text-[11px] uppercase tracking-[0.16em]">
                    {open.links.map((link) => (
                      <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-white/80 underline-offset-4 transition hover:text-white hover:underline">{link.label}</a>
                    ))}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-end px-6 pb-8 sm:px-12 lg:px-16">
              <button ref={closeRef} type="button" onClick={close} className="mono flex min-h-11 items-center border border-white px-7 text-[11px] uppercase tracking-[0.2em] text-white transition hover:bg-white hover:text-black">Back</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
