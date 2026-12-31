import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { getArtists, getReleases, getTeam, initials, isOptimizable } from "@/lib/content";
import { getSettings } from "@/lib/settings";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "About",
  alternates: { canonical: "/about" },
  description:
    "Melted Mindz Records is an independent distribution label from Birmingham, Alabama, founded in 2024. Artists keep their rights.",
};

/**
 * ③ About, black-inverted verbatim top: title and lead set in from
 * the left, a molten heat disc top-right, portrait bottom-left and
 * the label story in mono uppercase across the right column, with
 * the middle left empty. Facts, proof, terms, work, mission,
 * leadership and the call to action continue below in the same
 * black system.
 */
export default async function AboutPage() {
  const [team, s, artists, releases] = await Promise.all([getTeam(), getSettings(), getArtists(), getReleases()]);
  const rosterCount = artists.filter((a) => !a.isLegacy).length;
  const facts = [
    { label: "Founded", value: s.about_founded },
    { label: "Based in", value: s.about_based_in },
    { label: "Model", value: s.about_model },
  ].filter((f) => f.value);

  return (
    <div className="bg-[#0a0a0a] text-[#f2f0eb]">
      {/* INTRO: black, title + lead in from the left, heat disc
          top-right, portrait bottom-left, story right, middle empty */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[4%] top-28 h-44 w-44 rounded-full opacity-90 blur-[1px] sm:h-60 sm:w-60 lg:right-[7%] lg:top-[15vh] lg:h-72 lg:w-72"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, #fff7ed 0%, #ffb199 12%, #ff3d2e 34%, rgba(255,61,46,0.38) 58%, rgba(255,61,46,0) 74%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[4%] top-28 h-44 w-44 rounded-full border border-white/15 sm:h-60 sm:w-60 lg:right-[7%] lg:top-[15vh] lg:h-72 lg:w-72"
        />
        <div className="shell relative pb-24 pt-[18vh] lg:pb-32 lg:pt-[22vh]">
          <div className="lg:pl-[18%]">
            <p className="mono text-[11px] uppercase tracking-[0.22em] text-white/65">
              Melted Mindz Records
            </p>
            <h1 className="grotesk mt-6 text-[3rem] text-white sm:text-[4rem]">
              <span aria-hidden="true" className="mono mr-4 align-middle text-[1.2rem]">
                ③
              </span>
              About
            </h1>
            <p className="mt-10 max-w-md text-[15px] leading-7 text-white/80">{s.about_intro}</p>
          </div>

          <div className="mt-20 grid gap-12 lg:mt-[16vh] lg:grid-cols-[23%_minmax(0,1fr)_43%] lg:gap-0">
            {/* Portrait, bottom-left */}
            <div className="relative aspect-[3/4] w-full max-w-sm overflow-hidden bg-zinc-900 lg:max-w-none">
              {s.about_photo ? (
                <Image
                  src={s.about_photo}
                  alt="Melted Mindz Records"
                  fill
                  sizes="(max-width: 1024px) 384px, 23vw"
                  className="object-cover"
                  unoptimized={!isOptimizable(s.about_photo)}
                />
              ) : (
                <div className="absolute inset-0 flex flex-col justify-between border border-white/15 p-6">
                  <p className="mono text-[11px] uppercase tracking-[0.2em] text-white/60">
                    MMR{s.about_founded ? ` · Est. ${s.about_founded}` : ""}
                  </p>
                  <p className="grotesk text-[2rem] leading-tight text-white">
                    Melted
                    <br />
                    Mindz
                    <br />
                    Records
                  </p>
                  <p className="mono text-[11px] uppercase leading-relaxed tracking-[0.16em] text-white/60">
                    {s.about_based_in}
                  </p>
                </div>
              )}
            </div>

            {/* The middle stays empty */}
            <div aria-hidden="true" className="hidden lg:block" />

            {/* Story, mono uppercase, right column */}
            <div className="mono space-y-6 self-end text-[13px] uppercase leading-7 tracking-[0.04em] text-white/75">
              {s.about_story_1 && <p>{s.about_story_1}</p>}
              {s.about_story_2 && <p>{s.about_story_2}</p>}
            </div>
          </div>
        </div>
      </section>

      {/* FACTS */}
      <section className="border-y border-white/15">
        <dl className="shell grid text-center sm:grid-cols-3">
          {facts.map((f, i) => (
            <div
              key={f.label}
              className={`px-5 py-10 sm:px-10 sm:py-14 ${i > 0 ? "border-t border-white/15 sm:border-l sm:border-t-0" : ""}`}
            >
              <dt className="mono text-[11px] uppercase tracking-[0.16em] text-white/65">{f.label}</dt>
              <dd className="display mt-4 text-[2.4rem] sm:text-[2.8rem]">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* PROOF FROM THE LIVE CATALOGUE (real counts only) */}
      <section className="border-b border-white/15">
        <dl className="shell grid text-center sm:grid-cols-3">
          {[
            { label: "Artists on the roster", value: String(rosterCount) },
            { label: "Releases", value: String(releases.length) },
            { label: "Artist rights", value: "Artists keep theirs" },
          ].map((f, i) => (
            <div key={f.label} className={`px-5 py-10 sm:px-10 sm:py-14 ${i > 0 ? "border-t border-white/15 sm:border-l sm:border-t-0" : ""}`}>
              <dt className="mono text-[11px] uppercase tracking-[0.16em] text-white/65">{f.label}</dt>
              <dd className="display mt-4 text-[2.6rem] sm:text-[3.2rem]">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ARTIST-FIRST TERMS, stated only where they are signed */}
      <section className="border-b border-white/15">
        <div className="shell py-14 text-center">
          <p className="mono text-[11px] uppercase tracking-[0.22em] text-molten">The deal</p>
          <p className="mx-auto mt-5 max-w-3xl text-xl leading-relaxed text-white/90 sm:text-2xl">
            On signed distribution deals, artists keep ownership of their masters and the
            split runs 80/20 in the artist&rsquo;s favour. The label earns when the record does.
          </p>
        </div>
      </section>

      {/* WHAT THE LABEL DOES */}
      <section className="shell py-20 lg:py-28">
        <h2 className="display text-[3.6rem] sm:text-[5.5rem]">What we do</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            { title: "Artist development", text: "Creative direction, branding and long-term career building with each artist on the roster." },
            { title: "Releases & distribution", text: "Singles, EPs and albums released through the label, with artists keeping their rights." },
            { title: "Promotion", text: "Release campaigns, press announcements and content that puts each record in front of its audience." },
          ].map((card) => (
            <article key={card.title} className="border border-white/15 p-7">
              <h3 className="display text-[2.2rem]">{card.title}</h3>
              <p className="mt-4 leading-7 text-white/75">{card.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* MISSION + VISION (the story itself sits in the intro) */}
      <section className="shell pb-20 lg:pb-28">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-12 lg:col-span-5 lg:col-start-8">
            <div>
              <p className="mono text-[11px] uppercase tracking-[0.18em] text-white/75">Mission</p>
              <p className="mt-4 text-xl leading-snug">{s.about_mission}</p>
            </div>
            <div>
              <p className="mono text-[11px] uppercase tracking-[0.18em] text-white/75">Vision</p>
              <p className="mt-4 text-xl leading-snug">{s.about_vision}</p>
            </div>
          </div>
        </div>
      </section>

      {/* LEADERSHIP */}
      {team.length > 0 && (
        <section className="border-t border-white/15">
          <div className="shell py-20 lg:py-28">
            <h2 className="display text-center text-[3.6rem] sm:text-[5.5rem]">Leadership</h2>
            <ul className="mx-auto mt-12 grid max-w-5xl gap-12 sm:grid-cols-2 sm:gap-8">
              {team.map((m) => (
                <li key={m.name} className="text-center">
                  <div className="relative mx-auto h-32 w-32 overflow-hidden rounded-full bg-zinc-900 sm:h-40 sm:w-40">
                    {m.image ? (
                      <Image
                        src={m.image}
                        alt={m.name}
                        fill
                        sizes="160px"
                        className="object-cover"
                        unoptimized={!isOptimizable(m.image)}
                      />
                    ) : (
                      <span className="display absolute inset-0 flex items-center justify-center text-5xl text-white/70">
                        {initials(m.name)}
                      </span>
                    )}
                  </div>
                  <h3 className="display mt-6 text-[2.6rem]">{m.name}</h3>
                  {m.title && <p className="mono mt-2 text-[11px] uppercase leading-relaxed tracking-[0.14em] text-white/75">{m.title}</p>}
                  {m.bio && <p className="mx-auto mt-4 max-w-md text-[15px] leading-7 text-white/75">{m.bio}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="border-t border-white/15">
        <div className="shell py-20 text-center lg:py-28">
          <p className="display mx-auto max-w-4xl text-[3.4rem] sm:text-[5.5rem]">
            {s.about_cta}
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <a href={s.demo_url} target="_blank" rel="noopener noreferrer" className="caps inline-flex min-h-12 items-center bg-white px-8 py-4 text-[14px] text-black transition hover:bg-zinc-200">
              Get signed
            </a>
            <Link href="/contact" className="caps inline-flex min-h-12 items-center border border-white px-8 py-4 text-[14px] text-white transition hover:bg-white hover:text-black">
              Contact
            </Link>
          </div>
          {s.contact_email && (
            <a href={`mailto:${s.contact_email}`} className="mt-8 inline-block text-sm text-white/70 hover:text-white">
              {s.contact_email}
            </a>
          )}
          <p className="mono mx-auto mt-14 max-w-3xl text-[11px] uppercase leading-relaxed tracking-[0.16em] text-white/60">
            Careers &amp; internships — no open roles currently. Introduce yourself via{" "}
            <Link href="/contact" className="text-white underline underline-offset-4 hover:text-molten">
              Contact
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
