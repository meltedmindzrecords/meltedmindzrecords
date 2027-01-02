import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import Countdown from "@/components/Countdown";
import ReleaseCard from "@/components/ReleaseCard";
import SafeImage from "@/components/SafeImage";
import SectionHead from "@/components/SectionHead";
import { StreamButtons } from "@/components/LinkButtons";
import Tall from "@/components/Tall";
import { campaignStatus, catalogueCodes } from "@/lib/catalogue";
import {
  artistFor,
  getArtists,
  getReleases,
  isUpcoming,
  presaveLinks,
  realCover,
  streamLinks,
} from "@/lib/content";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const releases = await getReleases();
  return releases.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const release = (await getReleases()).find((r) => r.slug === slug);
  if (!release) return { title: "Release not found" };
  const title = `${release.title} — ${release.artist}`;
  const description =
    release.shortDescription ||
    release.description ||
    `${release.title} by ${release.artist} on Melted Mindz Records.`;
  // Share image: the real cover when there is one. The fallback-logo
  // sentinel is not artwork, so fall back to the site's SEO image, and
  // omit the image entirely (inheriting the layout metadata) when
  // neither exists. (PR #46 guard, preserved.)
  const shareImage = realCover(release.cover) ?? realCover((await getSettings()).seo_image);
  return {
    title,
    description,
    ...(shareImage
      ? {
          openGraph: { title, description, images: [shareImage] },
          twitter: { card: "summary_large_image" as const, title, description, images: [shareImage] },
        }
      : {}),
  };
}

export default async function ReleasePage({ params }: Props) {
  const { slug } = await params;
  const [releases, artists] = await Promise.all([getReleases(), getArtists()]);
  const release = releases.find((r) => r.slug === slug);
  if (!release) notFound();
  const artist = artistFor(release, artists);
  const upcoming = isUpcoming(release);
  const more = releases.filter((r) => r.slug !== release.slug).slice(0, 4);
  const now = Date.now();
  const codes = catalogueCodes(releases);
  const code = codes.get(release.slug) ?? null;
  // The structured catalogue object (Direction B): every field below is
  // real release data; missing fields are omitted, never filled in.
  const facts = [
    code ? { label: "Catalogue", value: code } : null,
    { label: "Artist", value: release.artist },
    release.type ? { label: "Format", value: release.type } : null,
    release.releaseDate ? { label: "Release date", value: release.releaseDate } : null,
    { label: "Status", value: campaignStatus(upcoming, release.releaseDate) },
  ].filter((f): f is { label: string; value: string } => f !== null);

  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-24 pt-28 sm:px-10 sm:pt-36">
      <p className="mono text-[11px] uppercase tracking-[0.18em] text-white/75">
        <Link href="/releases" className="underline underline-offset-4 hover:text-white">Releases</Link>
        {" · "}{campaignStatus(upcoming, release.releaseDate)}
        {code ? <span className="text-molten">{" · "}{code}</span> : null}
      </p>
      <div className="mt-10 grid items-start gap-12 lg:grid-cols-2 lg:gap-20">
        <div className="relative aspect-square overflow-hidden bg-zinc-900 ring-1 ring-white/10">
          <SafeImage
            src={release.cover}
            alt={`${release.title} cover art`}
            fallbackTitle={release.title}
            fallbackSubtitle={release.artist}
            sizes="(max-width: 1024px) 100vw, 50vw"
            priority
          />
        </div>
        <div className="min-w-0">
          <p className="mono text-[11px] uppercase tracking-[0.18em] text-white/75">
            {[code, release.type, release.releaseDate].filter(Boolean).join(" · ")}
          </p>
          <h1 className="display mt-4 break-words text-[16vw] sm:text-[6.5rem] lg:text-[8rem]">
            <Tall>{release.title}</Tall>
          </h1>
          <p className="caps mt-4 text-[17px] text-white">
            {artist ? (
              <Link href={`/artists/${artist.slug}`} className="underline underline-offset-4 hover:text-molten">
                <Tall>{release.artist}</Tall>
              </Link>
            ) : (
              <Tall>{release.artist}</Tall>
            )}
          </p>
          {(release.description || release.about) && (
            <div className="mt-8 max-w-xl space-y-5 text-lg leading-8 text-white/80">
              {release.description && <p>{release.description}</p>}
              {release.about && release.about !== release.description && <p>{release.about}</p>}
            </div>
          )}
          <dl className="mt-10 grid max-w-xl grid-cols-2 gap-px border border-white/12 bg-white/12 sm:grid-cols-3">
            {facts.map((fact) => (
              <div key={fact.label} className="bg-black px-4 py-4">
                <dt className="mono text-[10px] uppercase tracking-[0.16em] text-white/60">{fact.label}</dt>
                <dd className="mono mt-1.5 break-words text-[13px] text-white">{fact.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-10">
            {upcoming && release.releaseAt ? (
              <Countdown
                to={release.releaseAt}
                serverNow={now}
                className="max-w-[640px]"
                before={presaveLinks(release)}
                after={streamLinks(release)}
                name={release.title}
              />
            ) : (
              <StreamButtons links={streamLinks(release)} />
            )}
          </div>
          {artist && (
            <Link href={`/artists/${artist.slug}`} className="caps mt-10 inline-flex min-h-11 items-center border border-white px-6 py-3 text-[12px] text-white transition hover:bg-white hover:text-black">
              More from {artist.name} →
            </Link>
          )}
        </div>
      </div>

      {more.length > 0 && (
        <section aria-labelledby="more-releases" className="pt-20 lg:pt-28">
          <SectionHead index="02" eyebrow="The catalogue" title="More releases" id="more-releases" link={{ href: "/releases", label: "All releases" }} />
          <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
            {more.map((r) => (
              <ReleaseCard key={r.slug} release={r} code={codes.get(r.slug) ?? null} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
