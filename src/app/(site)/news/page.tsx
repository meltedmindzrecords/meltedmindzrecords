import type { Metadata } from "next";

import SafeImage from "@/components/SafeImage";
import { getNews, type NewsItem } from "@/lib/content";

// Edited at /admin; refreshed right after a save, or within a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "News",
  alternates: { canonical: "/news" },
  description: "Press releases and announcements from Melted Mindz Records.",
};

function sourceLabel(item: NewsItem): string {
  if (!item.link) return "Read more";
  try {
    const host = new URL(item.link).hostname.replace(/^www\./, "");
    if (host.includes("substack")) return "Read on Substack ↗";
    return `Read on ${host} ↗`;
  } catch {
    return "Read more ↗";
  }
}

export default async function NewsPage() {
  const news = await getNews();
  const [lead, ...rest] = news;

  return (
    <div className="paper"><div className="mx-auto max-w-[1440px] px-5 pb-32 pt-32 sm:px-8 sm:pt-44">
      <p className="mono text-[11px] uppercase tracking-[0.22em] text-white/75">Melted Mindz Records · Dated announcements</p>
      <h1 className="grotesk mt-6 text-[3rem] sm:text-[4rem]"><span aria-hidden="true" className="mono mr-4 align-middle text-[1.2rem]">④</span>News</h1>
      <p className="mt-6 max-w-2xl text-lg leading-8 text-white/75">
        Label announcements and press releases, newest first. Full stories open on the
        publication named on each card.
      </p>

      {!lead && (
        <p className="mt-14 border border-white/15 px-6 py-14 text-center text-lg text-white/80">
          No announcements are published yet. New releases and label news will be dated and listed here.
        </p>
      )}

      {lead && (
        <article className="mt-14 grid overflow-hidden border border-white/15 lg:grid-cols-2">
          <div className="relative aspect-[16/10] bg-zinc-900 lg:aspect-auto lg:min-h-[420px]">
            <SafeImage
              src={lead.image}
              alt=""
              fallbackTitle={lead.title}
              fallbackSubtitle={`${lead.category} · ${lead.date}`}
              sizes="(max-width: 1024px) 100vw, 50vw"
              priority
            />
          </div>
          <div className="flex flex-col justify-center p-7 sm:p-10">
            <p className="mono text-[11px] uppercase tracking-[0.16em] text-white/70">{lead.date} · {lead.category}</p>
            <h2 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">{lead.title}</h2>
            {lead.description && <p className="mt-6 text-[17px] leading-8 text-white/75">{lead.description}</p>}
            {lead.link && (
              <a href={lead.link} target="_blank" rel="noopener noreferrer" className="caps mt-8 inline-flex min-h-11 w-fit items-center bg-white px-6 py-3 text-[12px] text-black transition hover:bg-molten">
                {sourceLabel(lead)}
              </a>
            )}
          </div>
        </article>
      )}

      {rest.length > 0 && (
        <ul className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {rest.map((item) => (
            <li key={item.slug} className="flex flex-col overflow-hidden border border-white/15">
              <div className="relative aspect-[16/10] bg-zinc-900">
                <SafeImage
                  src={item.image}
                  alt=""
                  fallbackTitle={item.title}
                  fallbackSubtitle={`${item.category} · ${item.date}`}
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <p className="mono text-[11px] uppercase tracking-[0.16em] text-white/70">{item.date} · {item.category}</p>
                <h3 className="mt-4 text-2xl font-semibold leading-snug tracking-tight">{item.title}</h3>
                {item.description && <p className="mt-3 flex-1 text-[15px] leading-7 text-white/70">{item.description}</p>}
                {item.link && (
                  <a href={item.link} target="_blank" rel="noopener noreferrer" className="caps mt-6 inline-flex min-h-11 w-fit items-center border border-white/60 px-5 py-3 text-[11px] text-white transition hover:bg-white hover:text-black">
                    {sourceLabel(item)}
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
    </div>
  );
}
