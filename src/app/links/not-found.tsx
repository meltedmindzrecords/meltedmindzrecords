import Link from "next/link";

export default function LinksNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black px-5 text-center text-white">
      <p className="caps text-[11px] tracking-[0.28em] text-white/60">
        Melted Mindz Records
      </p>
      <h1 className="display mt-4 text-5xl leading-[0.86]">Artist not found</h1>
      <p className="mt-4 max-w-xs text-sm text-white/60">
        This link doesn&apos;t match an artist on Melted Mindz Records.
      </p>
      <Link
        href="/links"
        className="caps mt-8 inline-flex items-center gap-2 border border-white/25 px-6 py-3.5 text-[13px] text-white transition hover:border-white hover:bg-white hover:text-black"
      >
        All artists&apos; links
      </Link>
    </div>
  );
}
