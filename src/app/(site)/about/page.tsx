import type { Metadata } from "next";
import Image from "next/image";
import { isOptimizable } from "@/lib/content";
import { getSettings } from "@/lib/settings";
export const revalidate = 60;
export const metadata: Metadata = {
  title: "About Us",
  alternates: { canonical: "/about" },
  description: "Melted Mindz Records is an independent record label. Artists keep their rights.",
};
/**
 * ③ About Us — one black screen: title + lead in from ~18%, heat
 * disc top-right, portrait bottom-left, story in mono uppercase
 * right column, middle empty. No facts/proof/terms/team/CTA blocks
 * below: Rebellion's about is a single screen.
 */
export default async function AboutPage() {
  const s = await getSettings();
  return (
    <div className="about-page bg-[#0b0b0b] text-[#fefefe]">
      <section className="relative min-h-[100svh] overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute right-[4%] top-28 h-24 w-24 rounded-full opacity-90 sm:h-32 sm:w-32 lg:right-[7%] lg:top-[15vh]" style={{ background: "radial-gradient(circle at 50% 45%, #fff7ed 0%, #ffb199 12%, #ff3d2e 34%, rgba(255,61,46,0.38) 58%, rgba(255,61,46,0) 74%)" }} />
        <div className="relative px-5 pb-0 pt-[27vh] sm:px-10 lg:px-0">
          <div className="lg:pl-[18%]">
            <h1 className="grotesk text-[37px] leading-[42px] text-white sm:text-[56px] lg:text-[64px] lg:leading-[1.02]">
              <span aria-hidden="true" className="mono mr-4 align-middle text-[24px] lg:text-[32px]">③</span>
              About Us
            </h1>
            <p className="mt-10 max-w-md text-[15px] leading-7 text-white/80">{s.about_intro}</p>
          </div>
          <div className="mt-16 grid gap-12 lg:mt-[10vh] lg:grid-cols-[23%_minmax(0,1fr)_43%] lg:gap-0 lg:pl-[7%] lg:pr-[5%]">
            <div className="relative aspect-[3/4] w-full max-w-sm overflow-hidden bg-zinc-900 lg:max-w-none">
              {s.about_photo ? (
                <Image src={s.about_photo} alt="Melted Mindz Records" fill sizes="(max-width: 1024px) 384px, 23vw" className="object-cover" unoptimized={!isOptimizable(s.about_photo)} />
              ) : (
                <div className="absolute inset-0 flex flex-col justify-between border border-white/15 p-6">
                  <p className="mono text-[11px] uppercase tracking-[0.2em] text-white/60">MMR{s.about_founded ? ` · Est. ${s.about_founded}` : ""}</p>
                  <p className="grotesk text-[2rem] leading-tight text-white">Melted<br />Mindz<br />Records</p>
                  <p className="mono text-[11px] uppercase leading-relaxed tracking-[0.16em] text-white/60">{s.about_based_in}</p>
                </div>
              )}
            </div>
            <div aria-hidden="true" className="hidden lg:block" />
            <div className="mono space-y-6 self-end pb-24 text-[13px] uppercase leading-7 tracking-[0.04em] text-white/75 lg:pb-32">
              {s.about_story_1 && <p>{s.about_story_1}</p>}
              {s.about_story_2 && <p>{s.about_story_2}</p>}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
