import type { Metadata } from "next";

import ReleaseCard from "@/components/ReleaseCard";
import Reveal from "@/components/Reveal";
import { getReleases, outReleases, upcomingReleases } from "@/lib/content";
import { getSettings } from "@/lib/settings";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Releases",
  alternates: { canonical: "/releases" },
  description: "Singles, EPs and albums from Melted Mindz Records: coming soon and out now.",
};

export default async function ReleasesPage() {
  const settings = await getSettings();
  const all = await getReleases(settings.releases_order === "manual" ? "manual" : "date");
  const now = Date.now();
  const upcoming = upcomingReleases(all, now);
  const out = outReleases(all, now);

  return (
    <div className="shell pb-24 pt-28 sm:pt-36">
      <p className="caps text-[12px] text-white/80 sm:text-[13px]">The catalogue</p>
      <h1 className="display type-page mt-4">Releases</h1>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-white/12 pt-8">
        <p className="lede max-w-2xl">
          Every Melted Mindz Records release in the catalogue. Open a release for its story and
          listening links, or use Listen now and Pre-save straight from the card.
        </p>
        <p className="caps flex items-center gap-2.5 border border-white/20 px-5 py-3 text-[12px] text-white/85"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-molten" />
          {all.length} {all.length === 1 ? "release" : "releases"}
        </p>
      </div>

      {upcoming.length > 0 && (
        <section aria-labelledby="coming-soon" className="pt-16 lg:pt-24">
          <h2 id="coming-soon" className="caps flex items-center gap-3 text-[13px] text-white sm:text-[14px]">
            <span className="pulse-dot inline-block h-2.5 w-2.5 rounded-full bg-molten" aria-hidden="true" />
            Coming soon
          </h2>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
            {upcoming.map((r, i) => (
              <Reveal key={r.slug} delay={Math.min(i, 6) * 60}>
                <ReleaseCard release={r} priority={i < 2} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="out-now" className="pt-16 lg:pt-24">
        <h2 id="out-now" className="caps text-[13px] text-white sm:text-[14px]">Out now</h2>
        {out.length > 0 ? (
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
            {out.map((r, i) => (
              <Reveal key={r.slug} delay={Math.min(i, 6) * 60}>
                <ReleaseCard release={r} />
              </Reveal>
            ))}
          </div>
        ) : (
          <p className="mt-10 border border-white/15 px-6 py-14 text-center text-lg text-white/80">
            No released catalogue is listed yet. Coming-soon releases above are the next to land.
          </p>
        )}
      </section>
    </div>
  );
}
