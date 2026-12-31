"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";

import { PUBLIC_SITE_URL } from "@/lib/site";

import { useAdmin } from "./AdminShell";
import type { Row } from "./cms";
import {
  fetchPortalAdminReleases,
  portalReleaseDuplicatesCms,
  type PortalAdminRelease,
} from "./portalReleases";

const ARTIST_TOOLS_RELEASES_URL = "https://artisttools.meltedmindzrecords.com/admin/releases";

/**
 * Read-only list of the Artist Tools releases that are live on the
 * public website (Approved / Scheduled / Live via the
 * portal_public_releases view). They cannot be edited, reordered,
 * featured from here, or deleted here -- that all happens in Artist
 * Tools, and the buttons below go there / to the public page. No dead
 * controls: the only actions are real links.
 */
export default function PortalReleasesPanel({ cmsRows }: { cmsRows: Row[] }) {
  const { supabase } = useAdmin();
  const [rows, setRows] = useState<PortalAdminRelease[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchPortalAdminReleases(supabase).then(({ rows: fetched, error: fetchError }) => {
      if (cancelled) return;
      setRows(fetched);
      setError(fetchError);
    });
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  return (
    <section aria-labelledby="portal-releases-title" className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="portal-releases-title" className="text-2xl font-semibold tracking-tight">
            From Artist Tools
          </h2>
          <p className="mt-1 max-w-2xl text-[15px] leading-6 text-white/70">
            Approved, scheduled and live releases from the Artist Portal. These already show on
            meltedmindzrecords.com. They are read-only here — edit, reorder or unapprove them in
            Artist Tools. To feature one on the home page, pick it under Homepage.
          </p>
        </div>
        <a
          href={ARTIST_TOOLS_RELEASES_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="admin-btn"
        >
          Open Artist Tools releases ↗
        </a>
      </div>

      {rows === null ? (
        <p className="mt-8 text-white/70" role="status">
          Loading Artist Tools releases…
        </p>
      ) : error ? (
        <p className="mt-8 rounded-2xl border border-red-400/30 bg-red-500/10 p-6 text-[15px] text-red-100" role="alert">
          Couldn&apos;t load Artist Tools releases: {error}. The releases above are unaffected, and
          Artist Tools releases still show on the public site.
        </p>
      ) : rows.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-white/20 p-10 text-center text-white/70">
          No Artist Tools releases are approved and scheduled yet. When one is, it appears here and
          on the website automatically.
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
          {rows.map((r) => {
            const duplicate = portalReleaseDuplicatesCms(r, cmsRows);
            return (
              <li key={r.id} className="flex items-center gap-3 p-3 sm:gap-4 sm:p-4">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white/5 sm:h-16 sm:w-16">
                  {r.coverUrl ? (
                    <img src={r.coverUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[11px] text-white/40">
                      No image
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 break-words text-[15px] font-semibold leading-5 sm:text-[16px]">
                    {r.title}
                  </p>
                  <p className="truncate text-[13px] text-white/60">
                    {[r.artist, r.type, r.releaseDate].filter(Boolean).join(" · ")}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <span className="rounded-full bg-[#ff5a1f] px-2 py-0.5 text-[12px] font-medium text-black">From Artist Tools</span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[12px] font-medium text-white/80">{r.status}</span>
                    {duplicate && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[12px] font-medium text-white/80">Website CMS copy shows on site</span>}
                  </div>
                  <a
                    href={`${PUBLIC_SITE_URL}/releases/${r.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block text-[13px] text-[#ff8a5c] underline-offset-4 hover:underline"
                  >
                    View on site ↗<span className="sr-only"> ({r.title})</span>
                  </a>
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                  <a
                    href={ARTIST_TOOLS_RELEASES_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="admin-btn admin-btn-sm"
                    aria-label={`Edit ${r.title} in Artist Tools`}
                  >
                    Edit in Artist Tools ↗
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
