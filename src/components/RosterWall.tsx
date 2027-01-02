"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import SafeImage from "@/components/SafeImage";

/**
 * The roster wall (Direction A+, gallery system): every current
 * artist in a 4-column grid with enormous gutters on paper, 1:1
 * cells, L crop/registration marks outside the corners, mono name +
 * genre below-left. Hover grows a thick black frame as the image
 * shrinks inside it, with an outlined "See more" centred. Artists
 * without a usable photo get a typographic tile in the same frame.
 * The final cell is the submit-demo tile in the same crop frame.
 *
 * Tapping a tile opens the artist sheet: a black panel anchored to
 * the bottom, tilted -1deg like a pasted poster, grid peeking
 * behind -- portrait left, mono eyebrow, name, short bio, latest
 * release with its real smartlink, prev/next, outlined Back. The
 * full artist page (/artists/[slug]) stays one tap deeper and is
 * the shareable/SEO URL. Keyboard: tiles are buttons, Escape
 * closes, focus moves in, is trapped, and returns to the tile.
 */

export type WallArtist = {
  slug: string;
  name: string;
  genre: string;
  bio: string;
  image: string;
  /** True when `image` is a real press photo, not the fallback logo. */
  hasPhoto: boolean;
  latestTitle: string | null;
  latestMeta: string | null;
  latestHref: string | null;
  latestExternal: boolean;
  links: { label: string; href: string }[];
};

export default function RosterWall({
  artists,
  demoUrl,
}: {
  artists: WallArtist[];
  demoUrl?: string;
}) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const tileRefs = useRef(new Map<string, HTMLButtonElement>());
  const openIndex = artists.findIndex((a) => a.slug === openSlug);
  const open = openIndex >= 0 ? artists[openIndex] : null;

  const close = useCallback(() => {
    setOpenSlug((slug) => {
      if (slug) tileRefs.current.get(slug)?.focus();
      return null;
    });
  }, []);

  const step = useCallback(
    (delta: number) => {
      if (openIndex < 0 || artists.length === 0) return;
      const next = artists[(openIndex + delta + artists.length) % artists.length];
      setOpenSlug(next.slug);
    },
    [artists, openIndex],
  );

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, step]);

  if (artists.length === 0) {
    return (
      <p className="border border-current/20 px-6 py-14 text-center text-lg opacity-80">
        The roster is being updated. Artists will appear here as they are published.
      </p>
    );
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-14 px-2 sm:gap-x-10 lg:grid-cols-4 lg:gap-x-[7vw] lg:gap-y-24 lg:px-[3.5vw]">
        {artists.map((artist, i) => (
          <li key={artist.slug}>
            <button
              type="button"
              ref={(el) => {
                if (el) tileRefs.current.set(artist.slug, el);
                else tileRefs.current.delete(artist.slug);
              }}
              onClick={() => setOpenSlug(artist.slug)}
              aria-haspopup="dialog"
              aria-label={`${artist.name}${artist.genre ? `, ${artist.genre}` : ""} — open artist panel`}
              className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-8"
            >
              <span className="crop-marks block">
                <span className="tile-frame relative block aspect-square overflow-hidden bg-[#111]">
                  <span className="relative block h-full w-full overflow-hidden">
                    <SafeImage
                      src={artist.hasPhoto ? artist.image : null}
                      alt=""
                      fallbackTitle={artist.name}
                      fallbackSubtitle={artist.genre || undefined}
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                      priority={i < 4}
                      className="object-cover object-[50%_25%]"
                    />
                    <span className="tile-see-more absolute inset-0 flex items-center justify-center">
                      <span className="mono border border-white px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] text-white [text-shadow:0_1px_12px_rgba(0,0,0,0.8)]">
                        See more
                      </span>
                    </span>
                  </span>
                </span>
              </span>
              <span className="mono mt-4 block text-[12px] uppercase tracking-[0.14em]">
                {String(i + 1).padStart(2, "0")} · {artist.name}
              </span>
              {artist.genre ? (
                <span className="mono mt-1 block text-[11px] uppercase tracking-[0.14em] opacity-60">
                  {artist.genre}
                </span>
              ) : null}
            </button>
          </li>
        ))}
        {demoUrl ? (
          <li>
            <a
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group block focus-visible:outline-2 focus-visible:outline-offset-8"
              aria-label="Submit a demo to Melted Mindz Records"
            >
              <span className="crop-marks block">
                <span className="tile-frame relative flex aspect-square items-center justify-center bg-[#111] text-[#e7e5e0]">
                  <span className="grotesk px-6 text-center text-[1.7rem] leading-tight">
                    Your name
                    <br />
                    here?
                  </span>
                  <span className="tile-see-more absolute inset-0 flex items-end justify-center pb-8">
                    <span className="mono border border-white px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] text-white">
                      Submit demo
                    </span>
                  </span>
                </span>
              </span>
              <span className="mono mt-4 block text-[12px] uppercase tracking-[0.14em]">
                {String(artists.length + 1).padStart(2, "0")} · Submit demo
              </span>
              <span className="mono mt-1 block text-[11px] uppercase tracking-[0.14em] opacity-60">
                Get signed
              </span>
            </a>
          </li>
        ) : null}
      </ul>

      {open ? (
        <div className="fixed inset-0 z-[80]" role="presentation">
          <button
            type="button"
            aria-label={`Close ${open.name} panel`}
            onClick={close}
            className="absolute inset-0 h-full w-full cursor-default bg-black/45"
          />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="artist-panel-name"
            className="artist-sheet absolute inset-x-[2%] bottom-[-2%] top-[8%] overflow-y-auto bg-[#0a0a0a] text-[#f2f0eb] sm:inset-x-[4%] sm:top-[12%]"
          >
            <div className="grid min-h-full gap-10 px-6 pb-28 pt-10 sm:px-12 sm:pt-14 lg:grid-cols-[28%_minmax(0,1fr)] lg:gap-[8%] lg:px-16">
              <div className="relative aspect-[3/4] max-w-sm overflow-hidden bg-zinc-900 lg:max-w-none">
                <SafeImage
                  src={open.hasPhoto ? open.image : null}
                  alt={open.name}
                  fallbackTitle={open.name}
                  fallbackSubtitle={open.genre || undefined}
                  sizes="(max-width: 1024px) 80vw, 28vw"
                  className="object-cover object-[50%_25%]"
                />
              </div>
              <div className="min-w-0 pb-10">
                <p className="mono flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] uppercase tracking-[0.2em] text-white/60">
                  <span>Artist</span>
                  {open.genre ? <span className="text-molten">{open.genre}</span> : null}
                  <span className="ml-auto hidden sm:inline">Melted Mindz Records</span>
                </p>
                <h3 id="artist-panel-name" className="grotesk mt-6 break-words text-[2.4rem] text-white sm:text-[3rem]">
                  {open.name}
                </h3>
                <p className="mt-8 max-w-xl text-[17px] leading-8 text-white/85">
                  {open.bio ||
                    `${open.name} is on the Melted Mindz Records roster${open.genre ? `, working in ${open.genre}` : ""}. New music and announcements will appear on the full artist page as they are released.`}
                </p>
                {open.latestTitle ? (
                  <div className="mt-12 border-t border-white/15 pt-8">
                    <p className="mono text-[11px] uppercase tracking-[0.18em] text-white/60">
                      Latest release{open.latestMeta ? ` · ${open.latestMeta}` : ""}
                    </p>
                    <p className="grotesk mt-3 break-words text-[1.9rem] text-white">{open.latestTitle}</p>
                    {open.latestHref ? (
                      open.latestExternal ? (
                        <a
                          href={open.latestHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mono mt-6 inline-flex min-h-11 items-center border border-white px-6 py-3 text-[11px] uppercase tracking-[0.18em] text-white transition hover:bg-white hover:text-black"
                        >
                          Listen now
                        </a>
                      ) : (
                        <Link
                          href={open.latestHref}
                          className="mono mt-6 inline-flex min-h-11 items-center border border-white px-6 py-3 text-[11px] uppercase tracking-[0.18em] text-white transition hover:bg-white hover:text-black"
                        >
                          Release details
                        </Link>
                      )
                    ) : null}
                  </div>
                ) : null}
                {open.links.length > 0 ? (
                  <p className="mono mt-10 flex flex-wrap gap-x-6 gap-y-3 text-[11px] uppercase tracking-[0.16em]">
                    {open.links.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center text-white/80 underline-offset-4 transition hover:text-white hover:underline"
                      >
                        {link.label}
                      </a>
                    ))}
                  </p>
                ) : null}
                <Link
                  href={`/artists/${open.slug}`}
                  className="mono mt-4 inline-flex min-h-11 items-center text-[11px] uppercase tracking-[0.16em] text-white underline underline-offset-4 hover:text-molten"
                >
                  Full artist page — meltedmindzrecords.com/artists/{open.slug}
                </Link>
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 px-6 pb-8 sm:px-12 lg:px-16">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous artist"
                  className="mono flex min-h-11 items-center border border-white/50 px-4 text-[11px] uppercase tracking-[0.16em] text-white transition hover:bg-white hover:text-black"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next artist"
                  className="mono flex min-h-11 items-center border border-white/50 px-4 text-[11px] uppercase tracking-[0.16em] text-white transition hover:bg-white hover:text-black"
                >
                  Next →
                </button>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                className="mono flex min-h-11 items-center border border-white px-7 text-[11px] uppercase tracking-[0.2em] text-white transition hover:bg-white hover:text-black"
              >
                Back
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
