import Link from "next/link";
import type { ReactNode } from "react";

import Countdown from "@/components/Countdown";
import SafeImage from "@/components/SafeImage";
import Tall from "@/components/Tall";
import type { Release } from "@/lib/content";
import { isUpcoming, listenLink, presaveLinks } from "@/lib/content";

/**
 * Release card: cover (with branded fallback, never a broken image),
 * title and artist linking to the internal release page, and a visible
 * Listen / Pre-save button so the action is never hidden.
 */
export default function ReleaseCard({
  release,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
  showArtist = true,
  priority = false,
  below,
}: {
  release: Release;
  sizes?: string;
  showArtist?: boolean;
  priority?: boolean;
  below?: ReactNode;
}) {
  const upcoming = isUpcoming(release);
  const action = upcoming ? presaveLinks(release)[0] : null;
  const listen = listenLink(release);
  const actionHref = action?.href ?? listen;
  const actionLabel = upcoming ? (action?.label ?? "Pre-save") : "Listen now";
  return (
    <div className="group">
      <Link href={`/releases/${release.slug}`} className="block" aria-label={`${release.title} by ${release.artist}`}>
        <span className="card-lift relative block aspect-square overflow-hidden bg-zinc-900 ring-1 ring-white/10 transition group-hover:ring-white/40 group-focus-visible:ring-2 group-focus-visible:ring-white">
          <SafeImage
            src={release.cover}
            alt={`${release.title} cover art`}
            fallbackTitle={release.title}
            fallbackSubtitle={release.artist}
            sizes={sizes}
            priority={priority}
            className="card-img object-cover transition duration-700 group-hover:scale-[1.05]"
          />
          <span className="caps absolute left-3 top-3 bg-black/80 px-2.5 py-1.5 text-[10px] text-white">
            {upcoming ? "Coming soon" : "Out now"}
          </span>
        </span>
        <span className="caps mt-4 block text-[11px] leading-[1.4] text-white/70">
          {[release.type, release.releaseDate].filter(Boolean).join(" · ")}
        </span>
        <span className="display type-card mt-2 line-clamp-2 block break-words text-white transition group-hover:text-molten">
          <Tall>{release.title}</Tall>
        </span>
        {showArtist && release.artist && (
          <span className="caps mt-1.5 block truncate text-[13px] text-white/80">
            <Tall>{release.artist}</Tall>
          </span>
        )}
      </Link>
      {actionHref ? (
        <a
          href={actionHref}
          target="_blank"
          rel="noopener noreferrer"
          className="caps mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 bg-white px-4 py-3 text-[12px] text-black transition hover:bg-molten sm:w-auto sm:px-6"
        >
          {actionLabel} <span aria-hidden="true">↗</span>
        </a>
      ) : (
        <Link
          href={`/releases/${release.slug}`}
          className="caps mt-4 inline-flex min-h-11 w-full items-center justify-center border border-white/50 px-4 py-3 text-[12px] text-white transition hover:bg-white hover:text-black sm:w-auto sm:px-6"
        >
          Release details
        </Link>
      )}
      {upcoming && release.releaseAt ? (
        <Countdown to={release.releaseAt} serverNow={Date.now()} size="sm" className="mt-4" name={release.title} />
      ) : null}
      {below}
    </div>
  );
}
