import type { Metadata } from "next";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";

import ArtistGrid from "@/components/ArtistGrid";
import { LinkIcon } from "@/components/Icons";
import { present } from "@/components/LinkButtons";
import MailingListForm from "@/components/MailingListForm";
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
 * Atlantic-style artist page: huge left-aligned name, one large square
 * photo, a row of small outline icons, the artist's mailing list, then
 * "The Full Roster". Atlantic's template has no bio, no releases, no tour
 * dates and no player, so this page drops them too. No hover effect and no
 * animation — Atlantic has none.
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

  // Profile links in Atlantic's order (socials first, then streaming).
  // Only links the artist actually has are shown.
  const links = present([
    { label: "TikTok", href: info.tiktokUrl },
    { label: "Instagram", href: info.instagramUrl },
    { label: "YouTube", href: info.youtubeUrl },
    { label: "Apple Music", href: info.appleMusicUrl },
    { label: "Spotify", href: info.spotifyUrl },
  ]);
  const others = artists.filter((a) => a.slug !== info.slug);

  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-24 pt-28 sm:px-10 sm:pt-36">
      {/* Name + photo + links: a single centred column. */}
      <div className="mx-auto max-w-[720px]">
        <h1 className="display break-words text-[3.5rem] leading-[0.95] text-white sm:text-[4.5rem]">
          {info.name}
        </h1>
        <div className="relative mt-8 aspect-square w-full overflow-hidden bg-zinc-900">
          <Image
            src={info.image}
            alt={info.name}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 720px"
            className="object-cover object-[50%_25%]"
            unoptimized={!isOptimizable(info.image)}
          />
        </div>
        {links.length > 0 && (
          <div className="mt-6 flex items-center gap-5">
            {links.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${info.name} on ${label}`}
                title={label}
                className="text-2xl text-white/80"
              >
                <LinkIcon label={label} />
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Artist mailing list */}
      <div className="mt-16">
        <MailingListForm title={`Join ${info.name}'s Mailing List`} />
      </div>

      {/* The Full Roster */}
      {others.length > 0 && (
        <section className="mt-20">
          <h2 className="text-4xl font-extrabold text-white sm:text-5xl">The Full Roster</h2>
          <div className="mt-8">
            <ArtistGrid artists={others} />
          </div>
        </section>
      )}
    </div>
  );
}
