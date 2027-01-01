import Link from "next/link";
import FloodVideo from "@/components/FloodVideo";
import HeatGlow from "@/components/HeatGlow";
import { artistFor, getArtists, getReleases, pickFeatured, realCover } from "@/lib/content";
import { getSettings } from "@/lib/settings";
export const revalidate = 60;
/**
 * ① Home — fixed 100vh, no scroll, no footer. Paper #E6E6E6 field,
 * huge molten coil/disc object (>=700px wide, >=65vh, top-cropped,
 * ~300x250 prize disc at centre), primary nav spread mid-viewport,
 * circled-1 headline 52px bottom-left, corner location 12px
 * sentence case. Hovering nav floods the hero with the dark video
 * under a scrim; headline/nav use difference blending so they keep
 * contrast in both phases. Mobile: permanent black menu (Navbar),
 * paper hero, huge object centre-right, headline bottom-left, tall
 * subscribe device bottom-right.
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
  // One saturated full-bleed photo per nav item (own artist imagery,
  // colour-graded per item in CSS: red thermal / blue-pink / magenta / orange).
  const navPhotos = artists
    .filter((a) => !a.isLegacy && realCover(a.image))
    .map((a) => a.image);
  const floodFor = (i: number) => navPhotos[i % Math.max(navPhotos.length, 1)] ?? flood;
  const nav = [
    { href: "/artists", label: "Artists", external: false },
    { href: "/about", label: "About Us", external: false },
    { href: s.social_instagram || "https://www.instagram.com/meltedmindzhq", label: "Social", external: true },
    { href: "/contact", label: "Contact Us", external: false },
  ];
  return (
    <section data-section="1 Melted Mindz Records" className="hero-rebellion relative flex h-[100svh] flex-col overflow-hidden">
      {/* Dark flood phase: campaign artwork + hero video under a scrim. */}
      <div aria-hidden="true" className="hero-flood absolute inset-0">
        {[0, 1, 2, 3].map((i) =>
          floodFor(i) ? (
            <span
              key={i}
              className={`hero-flood-photo hero-flood-photo--${i + 1} absolute inset-0`}
              style={{ backgroundImage: `url(${JSON.stringify(floodFor(i))})` }}
            />
          ) : null,
        )}
        {s.hero_video ? <FloodVideo src={s.hero_video} poster={s.hero_poster} /> : null}
        <span className="hero-scrim absolute inset-0" />
      </div>
      {/* Signature object: huge chrome coil cropped by the top edge,
          ending in the molten prize disc at centre. */}
      <div aria-hidden="true" className="hero-object pointer-events-none">
        <span className="hero-coil" />
        <span className="hero-molten-disc" />
      </div>
      <HeatGlow>
        <div className="hero-inner relative z-10 flex h-[100svh] flex-col px-5 pb-10 pt-28 sm:px-10 lg:pb-14 lg:pt-32">
          <nav aria-label="Primary" className="hero-nav absolute inset-x-0 top-1/2 hidden -translate-y-1/2 lg:block">
            <ul className="mx-auto flex w-[64%] items-end justify-between">
              {nav.map((item) => (
                <li key={item.label}>
                  {item.external ? (
                    <a href={item.href} target="_blank" rel="noopener noreferrer" aria-label="Social — Melted Mindz Records on Instagram (opens in a new tab)" className="hero-flip grotesk">
                      {item.label}
                    </a>
                  ) : (
                    <Link href={item.href} className="hero-flip grotesk">
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <div className="hero-headline-wrap mt-auto lg:ml-[18%]">
            <h1 className="hero-headline hero-flip grotesk">
              <span aria-hidden="true" className="circled-num circled-num--home">1</span>
              Innovate. Inspire. Amplify.
            </h1>
            <p className="hero-subline hero-flip grotesk">
              / {s.about_based_in || "Birmingham, Alabama"}./
            </p>
          </div>
        </div>
      </HeatGlow>
    </section>
  );
}
