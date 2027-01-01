"use client";

import { useState } from "react";

/** Dark hero video layer: only visible once actually playing. */
export default function FloodVideo({ src, poster }: { src: string; poster?: string }) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed || !src) return null;
  return (
    <video
      className="hero-video-el absolute inset-0 h-full w-full object-cover"
      poster={poster || undefined}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      tabIndex={-1}
      aria-hidden="true"
      style={{ opacity: playing ? 0.55 : 0, transition: "opacity 0.6s ease" }}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onError={() => setFailed(true)}
    >
      <source src={src} type="video/mp4" onError={() => setFailed(true)} />
    </video>
  );
}
