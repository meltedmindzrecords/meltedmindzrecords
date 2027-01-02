"use client";

import Link from "next/link";

/** Branded error state with a real retry — never a dead end. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="shell flex min-h-[80svh] flex-col justify-end pb-20 pt-32">
      <p className="caps flex items-center gap-3 text-[12px] text-white/75">
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-molten" />
        Something went wrong
      </p>
      <h1 className="display type-page mt-4">Off the record</h1>
      <p className="lede mt-6 max-w-md">
        This page hit a snag loading. Try again, or head back to the music.
      </p>
      <div className="mt-10 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="caps btn-hot">
          Try again
        </button>
        <Link href="/" className="caps btn-line">Home</Link>
        <Link href="/artists" className="caps btn-line">Artists</Link>
        <Link href="/releases" className="caps btn-line">Releases</Link>
      </div>
    </div>
  );
}
