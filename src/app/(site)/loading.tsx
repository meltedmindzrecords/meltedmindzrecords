"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Route loading surface: black heat-field, centred logo/wordmark
 * lockup (~166px), a blinking mono 13px uppercase label with an
 * animated ellipsis, and a Skip button bottom-centre. Skip fades
 * the overlay out and unmounts it locally, so the loader can never
 * trap the visitor; the route itself still resolves normally
 * underneath (this component unmounts when the page is ready).
 * Reduced motion kills the blink/ellipsis/fade in globals.css.
 */
export default function Loading() {
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  if (gone) return null;

  const skip = () => {
    setLeaving(true);
    timer.current = setTimeout(() => setGone(true), 320);
  };

  return (
    <div
      className={`rebellion-loading fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#161616] text-[#fefefe] ${
        leaving ? "rebellion-loading--leaving" : ""
      }`}
      role="status"
      aria-label="Loading Melted Mindz Records"
    >
      <p className="grotesk absolute left-1/2 top-6 -translate-x-1/2 text-center text-[15px] leading-[18px]">
        Melted Mindz Records
      </p>
      <svg viewBox="0 0 48 48" aria-hidden="true" className="h-[166px] w-[166px] lg:h-[14vw] lg:w-[14vw]">
        <path fill="#fefefe" d="M24 2l4.5 13.5L42 8l-7.5 12L47 24l-12.5 4L42 40l-13.5-7.5L24 46l-4.5-13.5L6 40l7.5-12L1 24l12.5-4L6 8l13.5 7.5z"/>
        <circle cx="24" cy="24" r="4" fill="#d90404"/>
      </svg>

      <p className="rebellion-loading-label mono absolute bottom-20 left-1/2 -translate-x-1/2 text-[13px] uppercase tracking-[0.22em]">
        Loading
        <span aria-hidden="true" className="rebellion-loading-ellipsis">
          …
        </span>
      </p>

      <button
        type="button"
        onClick={skip}
        className="rebellion-focus mono absolute bottom-[max(21px,env(safe-area-inset-bottom))] left-1/2 inline-flex min-h-11 -translate-x-1/2 items-center px-5 text-[12.5px] uppercase tracking-[0.2em] text-[#fefefe]/80 underline-offset-4 hover:text-[#fefefe] hover:underline"
      >
        Skip
      </button>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
