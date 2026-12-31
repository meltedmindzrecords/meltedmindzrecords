"use client";

import Image from "next/image";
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
      <div className="flex w-[166px] flex-col items-center text-center">
        <Image
          src="/logo/Melted.Mindz.Records-Logo.jpg"
          alt=""
          width={150}
          height={150}
          priority
          className="h-[72px] w-[72px] rounded-full object-cover"
        />
        <p className="grotesk mt-4 text-[19px] leading-[22px]">
          Melted Mindz
          <br />
          Records
        </p>
      </div>

      <p className="rebellion-loading-label mono mt-10 text-[13px] uppercase tracking-[0.22em]">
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
