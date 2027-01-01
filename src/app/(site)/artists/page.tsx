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
 * ② The Artists — paper, liquid display heading (~50px, 300px wide,
 * solid circled numeral 44px) at x18, roster grid only below.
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
      <div className="artists-inner">
        <h1 className="inner-heading">
          <span aria-hidden="true" className="circled-num">2</span>
          The Artists
        </h1>
        <div className="artists-grid-wrap">
          <RosterWall artists={wallArtists} />
        </div>
      </div>
    </div>
  );
}
