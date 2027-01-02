import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { getArtists, isOptimizable } from "@/lib/content";
import { PUBLIC_SITE_URL } from "@/lib/site";

// Content is edited in Supabase; refresh at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Links",
  description: "Artist links from Melted Mindz Records.",
};

/**
 * The links subdomain's front page: every artist's link page in one
 * place. Each row goes to /links/<slug> (on the links host the proxy
 * serves it at the root-level /<slug>).
 */
export default async function LinksIndex() {
  const artists = await getArtists();
  return (
    <div className="min-h-screen bg-black px-5 pb-16 pt-10 text-white">
      <header className="mx-auto w-full max-w-md text-center">
        <p className="caps text-[11px] tracking-[0.28em] text-white/60">
          <Link href={PUBLIC_SITE_URL} className="transition hover:text-white">
            Melted Mindz Records
          </Link>
        </p>
        <h1 className="display mt-4 text-5xl leading-[0.86]">Artists</h1>
      </header>

      <main className="mx-auto mt-8 w-full max-w-md">
        <ul className="flex flex-col gap-3">
          {artists.map((a) => (
            <li key={a.slug}>
              <Link
                href={`/links/${a.slug}`}
                className="flex items-center gap-4 border border-white/15 bg-white/5 p-3 transition hover:border-white hover:bg-white/10"
              >
                <span className="relative block h-14 w-14 shrink-0 overflow-hidden bg-zinc-900">
                  <Image
                    src={a.image}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover object-[50%_25%]"
                    unoptimized={!isOptimizable(a.image)}
                  />
                </span>
                <span className="min-w-0">
                  <span className="display block truncate text-xl leading-none">
                    {a.name}
                  </span>
                  {a.genre ? (
                    <span className="mt-1 block truncate text-xs text-white/60">
                      {a.genre}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
