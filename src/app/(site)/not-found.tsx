import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="shell flex min-h-[80svh] flex-col justify-end pb-20 pt-32">
      <p className="eyebrow text-white/75">404</p>
      <h1 className="display type-page mt-4">Page not found</h1>
      <p className="mt-6 max-w-md text-white/80">
        This page doesn&apos;t exist or has moved.
      </p>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/"
          className="caps btn-hot"
        >
          Home
        </Link>
        <Link
          href="/artists"
          className="caps btn-line"
        >
          Artists
        </Link>
        <Link href="/releases" className="caps btn-line">Releases</Link>
        <a href="https://shop.meltedmindzrecords.com" className="caps btn-line">Shop</a>
      </div>
    </div>
  );
}
