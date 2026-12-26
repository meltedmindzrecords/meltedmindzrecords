"use client";

import Image from "next/image";
import { useState } from "react";

import { isOptimizable } from "@/lib/content";

/**
 * Image with a branded fallback. Broken or missing CMS artwork must never
 * show a broken-image icon or an invisible card: it falls back to a
 * black/red panel with the title set in display type.
 */
export default function SafeImage({
  src,
  alt,
  fallbackTitle,
  fallbackSubtitle,
  sizes,
  priority = false,
  className = "object-cover",
}: {
  src: string | null | undefined;
  alt: string;
  fallbackTitle: string;
  fallbackSubtitle?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const usable = Boolean(src) && !failed && !src!.includes("Melted.Mindz.Records-Logo");
  if (!usable) {
    return (
      <span
        role="img"
        aria-label={alt}
        className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-hidden bg-[radial-gradient(ellipse_at_80%_10%,rgba(255,61,46,0.45),transparent_60%)] bg-zinc-950 p-5 text-center"
      >
        <span className="caps text-[10px] tracking-[0.3em] text-white/70">Melted Mindz Records</span>
        <span className="display line-clamp-3 text-3xl text-white sm:text-4xl">{fallbackTitle}</span>
        {fallbackSubtitle ? (
          <span className="caps text-[11px] text-white/75">{fallbackSubtitle}</span>
        ) : null}
      </span>
    );
  }
  return (
    <Image
      src={src!}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      className={className}
      unoptimized={!isOptimizable(src!)}
      onError={() => setFailed(true)}
    />
  );
}
