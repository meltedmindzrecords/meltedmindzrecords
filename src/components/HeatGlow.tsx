"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The hero signature moment, scaled safe: a molten heat glow that
 * follows the pointer across the hero (the forge metaphor -- heat
 * under the surface), over the existing hero video/poster.
 *
 * Performance budget: no WebGL, no canvas, no extra dependency. One
 * rAF-throttled pointer handler writes two CSS variables; the glow is
 * a composited radial-gradient layer. Touch devices and
 * prefers-reduced-motion get the static glow (no listener at all),
 * and nothing on the hero depends on the pointer to be usable.
 */
export default function HeatGlow({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = el.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        el.style.setProperty("--heat-x", `${x}%`);
        el.style.setProperty("--heat-y", `${y}%`);
      });
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      el.removeEventListener("pointermove", onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className="heat-glow relative">
      {children}
    </div>
  );
}
