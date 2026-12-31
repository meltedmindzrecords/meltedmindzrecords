import Link from "next/link";
import HeatGlow from "@/components/HeatGlow";
import HeroVideo from "@/components/HeroVideo";
import { artistFor, getArtists, getReleases, pickFeatured, realCover } from "@/lib/content";
import { getSettings } from "@/lib/settings";
export const revalidate = 60;
/**
 * ① Home — one screen only, matching Rebellion: paper field,
 * signature object cropped top right-of-centre, primary nav spread
 * mid-viewport (desktop), circled-① slogan bottom-left ~18% with
 * location subline, fixed subscribe slot (layout). No sections
 * below the hero. Mobile (Theodore screenshot Dec 31 2026): paper
 * hero, black bar + black menu panel, slogan/subline bottom-left,
 * tall subscribe slot bottom-right.
 */
export default async function Home() {
  const [artists, settings] = await Promise.all([getArtists(), getSettings()]);
  const releases = await getReleases(settings.releases_order === "manual" ? "manual" : "date");
  const s = settings;
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const featured = pickFeatured(releases, s.featured_release, now);
  const featuredArtist = featured ? artistFor(featured, artists.filter((a) => !a.isLegacy)) : null;
  const flood = realCover(featured?.cover) ?? realCover(featuredArtist?.image);
  const nav = [
    { href: "/artists", label: "Artists", mark: "②", external: false },
    { href: "/about", label: "About Us", mark: "③", external: false },
    { href: s.social_instagram || "https://www.instagram.com/meltedmindzhq", label: "Social", mark: "↗", external: true },
    { href: "/contact", label: "Contact Us", mark: "④", external: false },
  ];
  return (
    <section data-section="① Melted Mindz Records" className="hero-rebellion relative flex h-[100svh] flex-col overflow-hidden">
      {flood ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={flood} alt="" aria-hidden="true" className="hero-video-layer absolute inset-0 h-full w-full object-cover brightness-[0.55]" />
      ) : null}
      <div aria-hidden="true" className="hero-object pointer-events-none absolute -top-16 right-0 z-[5] aspect-[4/5] w-[70vw] max-w-[300px] overflow-hidden sm:right-[10%] sm:w-[36vw] sm:max-w-[480px]">
        <HeroVideo src={s.hero_video} poster={s.hero_poster} posterImage={flood} className="absolute inset-0 h-full w-full object-cover" />
        <span className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_115%,rgba(255,61,46,0.5),transparent_65%)]" />
      </div>
      {/* Mobile signature object (≤1024px, CSS in globals): a tall
          chrome coil running centre-right, cropped top and bottom,
          ending in a molten disc — own object, Rebellion proportions.
          The desktop video panel is hidden on mobile, so no red
          panel / Pause / pink wash in the phone hero. */}
      <div aria-hidden="true" className="hero-object-mobile pointer-events-none">
        <span className="hero-coil" />
        <span className="hero-coil-rod" />
        <span className="hero-molten-disc" />
      </div>
      <HeatGlow>
        <div className="hero-inner relative z-10 flex h-[100svh] flex-col px-5 pb-10 pt-28 sm:px-10 lg:pb-14 lg:pt-32">
          <p className="hero-flip grotesk hidden">
            Innovate. Inspire.<br />Amplify.
          </p>
          <nav aria-label="Primary" className="hero-nav absolute inset-x-0 top-1/2 hidden -translate-y-1/2 lg:block">
            <ul className="mx-auto flex w-[64%] items-end justify-between">
              {nav.map((item) => (
                <li key={item.label}>
                  {item.external ? (
                    <a href={item.href} target="_blank" rel="noopener noreferrer" aria-label="Social — Melted Mindz Records on Instagram (opens in a new tab)" className="hero-flip grotesk inline-flex min-h-11 flex-col justify-end text-[15px] leading-[20px]">
                      <span aria-hidden="true" className="mono mb-2 text-[12px] tracking-normal">{item.mark}</span>{item.label}
                    </a>
                  ) : (
                    <Link href={item.href} className="hero-flip grotesk inline-flex min-h-11 flex-col justify-end text-[15px] leading-[20px]">
                      <span aria-hidden="true" className="mono mb-2 text-[12px] tracking-normal">{item.mark}</span>{item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-auto lg:ml-[18%]">
            <h1 className="hero-headline hero-flip grotesk max-w-[12ch] text-[37px] leading-[1.08] lg:text-[40px]">
              <span aria-hidden="true" className="mono mr-3 align-middle text-[20px] lg:text-[24px]">①</span>
              Innovate. Inspire. Amplify.
            </h1>
            <p className="hero-subline hero-flip grotesk mt-6 max-w-[16ch] text-[17px] leading-[1.35]">
              / {s.about_based_in || "Birmingham, Alabama"}./
            </p>
          </div>
        </div>
      </HeatGlow>
    </section>
  );
}
