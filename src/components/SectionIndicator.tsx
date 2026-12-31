"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Fixed bottom-left mono current-section indicator: the numbered
 * sections are the wayfinding spine, and this names where you are.
 * Reads [data-section] markers on the page; renders nothing on
 * pages without them. Desktop only: hidden at ≤1024px, where the
 * fixed mobile bar is the wayfinding chrome.
 * Re-scans on route change so the label never goes stale in the SPA.
 */
export default function SectionIndicator() {
  const pathname = usePathname();
  // Label is keyed to the route it was observed on, so a stale label
  // from the previous page never renders after SPA navigation.
  const [seen, setSeen] = useState<{ path: string; label: string } | null>(null);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-section]"));
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const next = (entry.target as HTMLElement).dataset.section;
            if (next) setSeen({ path: pathname, label: next });
          }
        }
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [pathname]);

  const label = seen?.path === pathname ? seen.label : null;
  if (!label) return null;
  return (
    <p
      aria-hidden="true"
      className="rebellion-section-indicator mono pointer-events-none fixed bottom-5 left-5 z-[60] hidden truncate text-[11px] uppercase tracking-[0.2em] text-white mix-blend-difference min-[1025px]:block"
    >
      {label}
    </p>
  );
}
