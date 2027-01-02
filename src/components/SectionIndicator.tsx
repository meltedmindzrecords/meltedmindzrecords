"use client";

import { useEffect, useState } from "react";

/**
 * Fixed bottom-left mono current-section indicator: the numbered
 * sections are the wayfinding spine, and this names where you are.
 * Reads [data-section] markers on the page; renders nothing on
 * pages without them.
 */
export default function SectionIndicator() {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-section]"));
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setLabel((entry.target as HTMLElement).dataset.section ?? null);
          }
        }
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  if (!label) return null;
  return (
    <p
      aria-hidden="true"
      className="mono pointer-events-none fixed bottom-5 left-5 z-[60] hidden text-[11px] uppercase tracking-[0.2em] text-white mix-blend-difference sm:block"
    >
      {label}
    </p>
  );
}
