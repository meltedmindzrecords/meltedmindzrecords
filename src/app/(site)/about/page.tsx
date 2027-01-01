import type { Metadata } from "next";
import SafeImage from "@/components/SafeImage";
import Emblem from "@/components/Emblem";
import { getArtists, realCover } from "@/lib/content";
import { getSettings } from "@/lib/settings";
export const revalidate = 60;
export const metadata: Metadata = {
  title: "About Us",
  alternates: { canonical: "/about" },
  description: "Melted Mindz Records is an independent record label. Artists keep their rights.",
};
/**
 * ③ About Us — black screen, measured desktop composition:
 * liquid heading x18 y195, mono kicker x18 y325, real photo
 * 337x520 at x18 y370, mono uppercase body 13px w605 at x1240
 * y370, emblem top-right under the header. Middle stays empty.
 */
export default async function AboutPage() {
  const [s, artists] = await Promise.all([getSettings(), getArtists()]);
  const rosterPhoto = artists.find((a) => !a.isLegacy && realCover(a.image))?.image;
  const photo = s.about_photo || rosterPhoto || "";
  return (
    <div className="about-page">
      <section className="about-stage relative overflow-hidden">
        <Emblem className="about-emblem" />
        <h1 className="inner-heading about-heading">
          <span aria-hidden="true" className="circled-num circled-num--light">3</span>
          About Us
        </h1>
        <p className="about-kicker mono">{s.about_intro}</p>
        <div className="about-photo">
          {photo ? (
            <SafeImage src={photo} alt="Melted Mindz Records artist" fallbackTitle="Melted Mindz Records" sizes="(max-width: 1024px) 80vw, 337px" className="object-cover" />
          ) : (
            <div className="about-photo-empty">
              <Emblem className="h-24 w-32 text-white" />
            </div>
          )}
        </div>
        <div className="about-body mono">
          {s.about_story_1 && <p>{s.about_story_1}</p>}
          {s.about_story_2 && <p>{s.about_story_2}</p>}
          {s.about_mission && <p>{s.about_mission}</p>}
        </div>
      </section>
    </div>
  );
}
