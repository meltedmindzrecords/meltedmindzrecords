"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import SafeImage from "@/components/SafeImage";
import Tall from "@/components/Tall";

/**
 * Featured campaign slot (Directions A/C): rotates the current
 * releases -- featured first, then newest out / next up -- one at a
 * time. Auto-advance is pausable, stops on hover/focus, and never
 * starts under prefers-reduced-motion. Prev/next and dots are real
 * buttons; cover and title are not internal links (there are no
 * standalone release pages) -- the single action is the release's
 * external smartlink / pre-save, absent when none exists.
 */

export type Campaign = {
  slug: string;
  title: string;
  artist: string;
  cover: string;
  status: string;
  meta: string;
  actionHref: string | null;
  actionLabel: string;
  actionExternal: boolean;
};

const ROTATE_MS = 6500;

export default function CampaignRotator({ campaigns }: { campaigns: Campaign[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const reducedMotion = useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );

  const go = useCallback(
    (next: number) => setIndex(((next % campaigns.length) + campaigns.length) % campaigns.length),
    [campaigns.length],
  );

  useEffect(() => {
    if (paused || reducedMotion || campaigns.length < 2) return;
    timer.current = setInterval(() => setIndex((i) => (i + 1) % campaigns.length), ROTATE_MS);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [paused, reducedMotion, campaigns.length, index]);

  if (campaigns.length === 0) return null;
  const campaign = campaigns[Math.min(index, campaigns.length - 1)];

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div key={campaign.slug} className="campaign-in grid items-end gap-8 sm:grid-cols-[minmax(0,1fr)_220px] lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <p className="mono flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-white/85">
            <span className="pulse-dot inline-block h-2.5 w-2.5 rounded-full bg-molten" aria-hidden="true" />
            {campaign.status}
            {campaign.meta ? <span className="text-white/60">{campaign.meta}</span> : null}
          </p>
          <p className="grotesk mt-4 break-words text-[2.6rem] text-white sm:text-[3.6rem]">{campaign.title}</p>
          <p className="caps mt-3 text-[16px] text-white/90">
            <Tall>{campaign.artist}</Tall>
          </p>
          {campaign.actionHref && campaign.actionExternal ? (
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={campaign.actionHref} target="_blank" rel="noopener noreferrer" className="mono inline-flex min-h-11 items-center border border-white px-6 py-3 text-[11px] uppercase tracking-[0.18em] text-white transition hover:bg-white hover:text-black">
                {campaign.actionLabel}
              </a>
            </div>
          ) : null}
        </div>
        {campaign.actionHref && campaign.actionExternal ? (
          <a
            href={campaign.actionHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${campaign.actionLabel} — ${campaign.title} by ${campaign.artist}`}
            className="card-lift group relative block aspect-square w-44 overflow-hidden shadow-[0_40px_90px_rgba(0,0,0,0.75)] ring-1 ring-white/15 sm:w-full"
          >
          <SafeImage
            src={campaign.cover}
            alt={`${campaign.title} cover art`}
            fallbackTitle={campaign.title}
            fallbackSubtitle={campaign.artist}
            sizes="(max-width: 640px) 176px, 260px"
            priority
            className="card-img object-cover transition duration-700 group-hover:scale-[1.04]"
          />
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 origin-left scale-x-0 bg-molten transition-transform duration-500 group-hover:scale-x-100" />
          </a>
        ) : (
          <div className="card-lift group relative block aspect-square w-44 overflow-hidden shadow-[0_40px_90px_rgba(0,0,0,0.75)] ring-1 ring-white/15 sm:w-full">
          <SafeImage
            src={campaign.cover}
            alt={`${campaign.title} cover art`}
            fallbackTitle={campaign.title}
            fallbackSubtitle={campaign.artist}
            sizes="(max-width: 640px) 176px, 260px"
            priority
            className="card-img object-cover transition duration-700 group-hover:scale-[1.04]"
          />
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 origin-left scale-x-0 bg-molten transition-transform duration-500 group-hover:scale-x-100" />
          </div>
        )}
      </div>

      {campaigns.length > 1 ? (
        <div className="mt-8 flex items-center gap-3">
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous featured release"
            className="flex h-11 w-11 items-center justify-center border border-white/40 text-white transition hover:bg-white hover:text-black"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next featured release"
            className="flex h-11 w-11 items-center justify-center border border-white/40 text-white transition hover:bg-white hover:text-black"
          >
            →
          </button>
          <div className="flex items-center gap-2" role="group" aria-label="Featured releases">
            {campaigns.map((c, i) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show ${c.title} by ${c.artist}`}
                aria-current={i === index || undefined}
                className={`h-11 px-1 ${i === index ? "text-molten" : "text-white/50 hover:text-white"}`}
              >
                <span aria-hidden="true" className={`block h-1 ${i === index ? "w-8 bg-molten" : "w-4 bg-current"}`} />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play featured release rotation" : "Pause featured release rotation"}
            className="mono ml-auto min-h-11 px-2 text-[11px] uppercase tracking-[0.16em] text-white/70 transition hover:text-white"
          >
            {paused ? "Play" : "Pause"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
