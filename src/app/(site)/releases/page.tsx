import type { Metadata } from "next";

import ReleaseCard from "@/components/ReleaseCard";
import Reveal from "@/components/Reveal";
import SectionHead from "@/components/SectionHead";
import { catalogueCodes, groupReleasesByYear } from "@/lib/catalogue";
import { getReleases, isUpcoming, upcomingReleases } from "@/lib/content";
import { getSettings } from "@/lib/settings";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Releases",
  alternates: { canonical: "/releases" },
  description: "Singles, EPs and albums from Melted Mindz Records: coming soon and out now, by catalogue year.",
};

/**
 * The catalogue (Direction B): coming-soon first, then the archive
 * grouped by release year, newest year first. Every release carries
 * its derived catalogue code (MMR-YYYY-NNN, see src/lib/catalogue.ts)
 * in mono metadata on the card.
 */
export default async function ReleasesPage() {
  const settings = await getSettings();
  const all = await getReleases(settings.releases_order === "manual" ? "manual" : "date");
  const now = Date.now();
  const codes = catalogueCodes(all);
  const upcoming = upcomingReleases(all, now);
  const archive = all.filter((r) => !isUpcoming(r, now));
  const years = groupReleasesByYear(archive);

  let n = 0;
  const idx = () => String(++n).padStart(2, "0");

  return (
    <div className="paper"><div className="shell pb-32 pt-32 sm:pt-44">
      <p className="mono text-[11px] uppercase tracking-[0.22em] text-white/75">
        Melted Mindz Records · The catalogue
      </p>
      <h1 className="grotesk mt-6 text-[3rem] sm:text-[4rem]"><span aria-hidden="true" className="mono mr-4 align-middle text-[1.2rem]">③</span>Releases</h1>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-white/12 pt-8">
        <p className="lede max-w-2xl">
          Every Melted Mindz Records release in the catalogue, grouped by year. Open a release
          for its story and listening links, or use Listen now and Pre-save straight from the card.
        </p>
        <p className="mono flex items-center gap-2.5 border border-white/20 px-5 py-3 text-[11px] uppercase tracking-[0.16em] text-white/85">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-molten" />
          {all.length} {all.length === 1 ? "release" : "releases"}
        </p>
      </div>

      {upcoming.length > 0 && (
        <section aria-labelledby="coming-soon" className="pt-16 lg:pt-24">
          <SectionHead index={idx()} eyebrow="Next from the label" title="Coming soon" id="coming-soon" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
            {upcoming.map((r, i) => (
              <Reveal key={r.slug} delay={Math.min(i, 6) * 60}>
                <ReleaseCard release={r} code={codes.get(r.slug) ?? null} priority={i < 2} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {years.length > 0 ? (
        years.map((group) => (
          <section key={group.year} aria-labelledby={`releases-${group.year}`} className="pt-16 lg:pt-24">
            <SectionHead
              index={idx()}
              eyebrow={group.year === "Undated" ? "Date to be confirmed" : "Catalogue year"}
              title={group.year}
              id={`releases-${group.year}`}
            />
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
              {group.releases.map((r, i) => (
                <Reveal key={r.slug} delay={Math.min(i, 6) * 60}>
                  <ReleaseCard release={r} code={codes.get(r.slug) ?? null} />
                </Reveal>
              ))}
            </div>
          </section>
        ))
      ) : (
        <section aria-labelledby="out-now" className="pt-16 lg:pt-24">
          <SectionHead index={idx()} eyebrow="The catalogue" title="Out now" id="out-now" />
          <p className="border border-white/15 px-6 py-14 text-center text-lg text-white/80">
            No released catalogue is listed yet.
            {upcoming.length > 0 ? " Coming-soon releases above are the next to land." : ""}
          </p>
        </section>
      )}
    </div>
    </div>
  );
}
