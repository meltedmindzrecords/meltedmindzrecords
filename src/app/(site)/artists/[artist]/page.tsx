import type { Metadata } from "next";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";

import ArtistGrid from "@/components/ArtistGrid";
import { LinkIcon } from "@/components/Icons";
import { present } from "@/components/LinkButtons";
import MailingListForm from "@/components/MailingListForm";
import { SHOP_URL } from "@/lib/site";
import {
  findMovedArtist,
  getArtist,
  getArtists,
  isOptimizable,
} from "@/lib/content";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

type Props = { params: Promise<{ artist: string }> };

export async function generateStaticParams() {
  const artists = await getArtists();
  return artists.map((a) => ({ artist: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { artist } = await params;
  const info = await getArtist(artist);
  if (!info) return { title: "Artist not found" };
  return {
    title: info.name,
    description: info.bio || `${info.name} on Melted Mindz Records.`,
    openGraph: { images: [info.image] },
  };
}

/**
 * Atlantic-style artist page, from Atlantic's own code: two columns on
 * desktop — photo left (max-width 36%, margin-left 10%), text right
 * (max-width 40%, margins 4% left / 10% right): name, socials, then the
 * mailing list, unboxed like Atlantic's. Atlantic's template has no bio,
 * no releases, no tour dates and no player, so this page drops them too —
 * and no MMR artist has a bio on file, so no description block is
 * rendered. On phones the columns stack: a big title above the photo,
 * text below. Below the detail, the roster grid follows with no heading
 * (Atlantic has none) and excludes the current artist.
 */
export default async function ArtistProfile({ params }: Props) {
  const { artist } = await params;
  const [info, artists] = await Promise.all([getArtist(artist), getArtists()]);

  if (!info) {
    // The artist's page address changed in /admin: send old links to the new page.
    const moved = await findMovedArtist(artist);
    if (moved) permanentRedirect(`/artists/${moved.slug}`);
    notFound();
  }

  // Profile links in Atlantic's order: shopping bag first (only when the
  // artist has a shop), then TikTok, Facebook, X, Instagram, Apple Music,
  // Amazon Music, Spotify, YouTube, Website last (only when the artist
  // has a website). Only links the artist actually has are shown — no
  // shop URL means no bag, no website URL means no globe, and no link is
  // ever invented.
  const links = present([
    { label: "Shop", href: info.shopUrl },
    { label: "TikTok", href: info.tiktokUrl },
    { label: "Facebook", href: info.facebookUrl },
    { label: "X", href: info.xUrl },
    { label: "Instagram", href: info.instagramUrl },
    { label: "Apple Music", href: info.appleMusicUrl },
    { label: "Amazon Music", href: info.amazonMusicUrl },
    { label: "Spotify", href: info.spotifyUrl },
    { label: "YouTube", href: info.youtubeUrl },
    { label: "Website", href: info.websiteUrl },
  ]);
  // "The Full Roster" stays in the same group as this artist: a legacy
  // artist's page lists the other legacy artists, not the current roster.
  const others = artists.filter((a) => a.slug !== info.slug && a.isLegacy === info.isLegacy);

  return (
    <div className="artist-detail pb-24 pt-28 sm:pt-36">
      {/* Photo column. The big title above the photo shows below 1024px
          only; on desktop the title lives in the right column. */}
      <div className="artistDetailLeftWrap">
        <h1 className="artist-detail-title-mobile">{info.name}</h1>
        <div className="detail relative aspect-square w-full overflow-hidden bg-zinc-900">
          <Image
            src={info.image}
            alt={info.name}
            fill
            preload
            sizes="(max-width: 1024px) 85vw, 36vw"
            className="object-cover object-[50%_25%]"
            unoptimized={!isOptimizable(info.image)}
          />
        </div>
      </div>
      {/* Text column: name, socials, mailing list. */}
      <div className="artistDetailRightWrap">
        <h1 className="artist-detail-title">{info.name}</h1>
        {links.length > 0 && (
          <div className="artistDetailSocials">
            {links.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={
                  label === "Shop" ? `${info.name}'s shop` : `${info.name} on ${label}`
                }
                title={label === "Shop" ? "Shop" : label}
              >
                <LinkIcon label={label} className="block h-auto w-full" />
              </a>
            ))}
          </div>
        )}
        <a
          href={SHOP_URL}
          className="caps mt-8 inline-flex min-h-11 items-center border border-white px-5 py-3 text-[12px] text-white transition hover:bg-white hover:text-black"
        >
          Melted Mindz Shop →
        </a>
        {/* Artist mailing list — Atlantic's unboxed layout and Atlantic's
            exact label-wide heading (measured live on Atlantic's artist
            pages); the consent text is still auto-filled with this
            artist's name. */}
        <div className="artist-detail-mailing">
          <MailingListForm
            title="Join Our Mailing List To Hear The Latest From All Our Artists"
            variant="plain"
            consentArtistName={info.name}
          />
        </div>
      </div>

      {/* The roster grid follows the hero directly — Atlantic has no
          heading above it on the detail page. */}
      {others.length > 0 && (
        <section className="artist-full-roster">
          <ArtistGrid artists={others} />
        </section>
      )}
    </div>
  );
}
