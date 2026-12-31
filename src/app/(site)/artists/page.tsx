import type { Metadata } from "next";
import RosterWall, { type WallArtist } from "@/components/RosterWall";
import { getArtists, realCover } from "@/lib/content";
export const revalidate = 60;
export const metadata: Metadata = {
  title: "Artists",
  alternates: { canonical: "/artists" },
  description: "The Melted Mindz Records roster.",
};
/**
 * ② The Artists — paper, centred title low in first viewport, then
 * roster grid only. No intro, count, filter, search, legacy toggle
 * or demo tile: Rebellion has none of those.
 */
export default async function ArtistsPage() {
  const artists = await getArtists();
  const current = artists
    .filter((a) => !a.isLegacy)
    .sort((a, b) => a.name.trim().localeCompare(b.name.trim(), "en", { sensitivity: "base", numeric: true }));
  const wallArtists: WallArtist[] = current.map((artist) => ({
    slug: artist.slug,
    name: artist.name,
    bio: artist.bio,
    image: artist.image,
    hasPhoto: realCover(artist.image) !== null,
    links: [
      { label: "Spotify", href: artist.spotifyUrl },
      { label: "Apple Music", href: artist.appleMusicUrl },
      { label: "YouTube", href: artist.youtubeUrl },
      { label: "Instagram", href: artist.instagramUrl },
      { label: "TikTok", href: artist.tiktokUrl },
    ].filter((l): l is { label: string; href: string } => Boolean(l.href)),
  }));
  return (
    <div className="paper artists-page">
      <div className="artists-inner px-[7%] pb-32 pt-[28vh]">
        <h1 className="grotesk text-center text-[37px] leading-[42px] sm:text-[56px] sm:leading-[1.02] lg:text-[64px]">
          <span aria-hidden="true" className="mono mr-4 align-middle text-[24px] lg:text-[32px]">②</span>
          The Artists
        </h1>
        <div className="artists-grid-wrap mt-[12vh]">
          <RosterWall artists={wallArtists} />
        </div>
      </div>
    </div>
  );
}
