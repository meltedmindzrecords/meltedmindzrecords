"use client";

import { useState } from "react";
import Emblem from "@/components/Emblem";

/** Route loading surface: same black starfield loader as the intro. */
export default function Loading() {
  const [gone, setGone] = useState(false);
  if (gone) return null;
  return (
    <div className="loader-overlay" role="status" aria-label="Loading Melted Mindz Records">
      <p className="loader-wordmark grotesk">Melted Mindz Records</p>
      <Emblem className="loader-emblem" />
      <p className="loader-label mono">
        Loading<span aria-hidden="true" className="loader-ellipsis">…</span>
      </p>
      <button type="button" onClick={() => setGone(true)} className="loader-skip grotesk">
        Skip
      </button>
    </div>
  );
}
