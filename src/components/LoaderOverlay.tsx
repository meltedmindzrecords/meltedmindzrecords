"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Emblem from "@/components/Emblem";

/**
 * Intro / route-transition loader: black starfield, wordmark
 * top-centre, emblem 280x210 centre, mono LOADING bottom, Skip.
 * Shows briefly on first load and on every route change; Skip (or
 * the timer) fades it out. Content renders underneath throughout,
 * so the loader can never trap the visitor. Reduced motion: no
 * overlay at all.
 */
export default function LoaderOverlay() {
  const pathname = usePathname();
  // Phase is keyed to the route, so a navigation re-shows the loader
  // without synchronously setting state inside an effect.
  const [phase, setPhase] = useState<{ path: string; state: "in" | "leaving" | "gone" }>({
    path: "",
    state: "in",
  });
  const first = useRef(true);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hold = reduce ? 0 : first.current ? 1150 : 520;
    first.current = false;
    timers.current.forEach(clearTimeout);
    timers.current = [
      setTimeout(() => setPhase({ path: pathname, state: "leaving" }), hold),
      setTimeout(() => setPhase({ path: pathname, state: "gone" }), hold + 340),
    ];
    return () => timers.current.forEach(clearTimeout);
  }, [pathname]);

  const current = phase.path === pathname ? phase.state : "in";
  if (current === "gone" || pathname?.startsWith("/admin")) return null;
  const leaving = current === "leaving";

  const skip = () => {
    timers.current.forEach(clearTimeout);
    setPhase({ path: pathname, state: "leaving" });
    timers.current = [setTimeout(() => setPhase({ path: pathname, state: "gone" }), 300)];
  };

  return (
    <div
      className={`loader-overlay ${leaving ? "loader-overlay--leaving" : ""}`}
      role="status"
      aria-label="Loading Melted Mindz Records"
    >
      <p className="loader-wordmark grotesk">Melted Mindz Records</p>
      <Emblem className="loader-emblem" />
      <p className="loader-label mono">
        Loading<span aria-hidden="true" className="loader-ellipsis">…</span>
      </p>
      <button type="button" onClick={skip} className="loader-skip grotesk">
        Skip
      </button>
    </div>
  );
}
