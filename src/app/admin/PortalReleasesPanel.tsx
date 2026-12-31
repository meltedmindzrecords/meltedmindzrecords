"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useState } from "react";

import {
  linkedCmsRow,
  orphanedPulledRows,
  portalPullState,
  type PortalPullState,
} from "@/lib/portalReleases";
import { PUBLIC_SITE_URL } from "@/lib/site";

import { useAdmin } from "./AdminShell";
import type { Row } from "./cms";
import {
  fetchPortalAdminReleases,
  portalReleaseDuplicatesCms,
  pullPortalReleases,
  removePulledRelease,
  unpublishPulledRelease,
  type PortalAdminRelease,
} from "./portalReleases";

const ARTIST_TOOLS_RELEASES_URL = "https://artisttools.meltedmindzrecords.com/admin/releases";

const STATE_LABEL: Record<PortalPullState, string> = {
  "not-pulled": "Not pulled yet",
  pulled: "In Admin · on main site",
  "update-available": "Artist Tools changed — update available",
  "pulled-hidden": "In Admin · hidden from main site",
};

/**
 * Artist Tools -> Admin -> Main Site.
 *
 * Approved / Scheduled / Live releases from Artist Tools, with a pull
 * action that imports them into this Admin's CMS (public.releases).
 * Once pulled, the CMS copy above is the one the main site serves --
 * editable, featureable, sortable, hideable here. Until pulled, the
 * release still shows on the main site via the public fallback, so
 * nothing live disappears. Re-pulling refreshes Artist Tools fields
 * (title, artist, date, cover, listen links) and preserves Admin
 * fields (featured, order, descriptions, pre-save, visibility).
 */
export default function PortalReleasesPanel({
  cmsRows,
  onChanged,
}: {
  cmsRows: Row[];
  /** Reload the CMS list + refresh the public site after a change. */
  onChanged?: (verb: string) => Promise<void>;
}) {
  const { supabase } = useAdmin();
  const [rows, setRows] = useState<PortalAdminRelease[] | null>(null);
  const [error, setError] = useState("");
  const [pullAvailable, setPullAvailable] = useState(true);
  const [busy, setBusy] = useState<string>("");
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    const fetched = await fetchPortalAdminReleases(supabase);
    setRows(fetched.rows);
    setError(fetched.error);
    setPullAvailable(fetched.pullAvailable);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const after = async (verb: string) => {
    await load();
    if (onChanged) await onChanged(verb);
  };

  const pull = async (portalId: number | null, label: string) => {
    setBusy(portalId === null ? "all" : `pull-${portalId}`);
    setNotice(null);
    const { summary, error: pullError } = await pullPortalReleases(supabase, portalId);
    setBusy("");
    if (pullError || !summary) {
      setNotice({ kind: "error", text: `Couldn't pull ${label}: ${pullError}` });
      return;
    }
    const parts = [
      summary.imported ? `${summary.imported} imported` : "",
      summary.updated ? `${summary.updated} updated` : "",
      summary.skipped ? `${summary.skipped} already up to date` : "",
    ].filter(Boolean);
    setNotice({
      kind: "ok",
      text: `Pulled from Artist Tools: ${parts.join(", ") || "nothing to pull"}. Pulled releases are in the list above and on the main site.`,
    });
    await after("Pulled from Artist Tools");
  };

  const unpublish = async (cmsId: number, title: string) => {
    setBusy(`unpublish-${cmsId}`);
    setNotice(null);
    const err = await unpublishPulledRelease(supabase, cmsId);
    setBusy("");
    if (err) {
      setNotice({ kind: "error", text: `Couldn't unpublish “${title}”: ${err}` });
      return;
    }
    setNotice({ kind: "ok", text: `“${title}” is hidden from the main site. The Admin copy is kept.` });
    await after(`Unpublished “${title}”`);
  };

  const remove = async (cmsId: number, title: string) => {
    if (!window.confirm(`Remove the Admin copy of “${title}”? If it is still approved in Artist Tools it returns to the main site via the fallback and can be pulled again.`)) return;
    setBusy(`remove-${cmsId}`);
    setNotice(null);
    const err = await removePulledRelease(supabase, cmsId);
    setBusy("");
    if (err) {
      setNotice({ kind: "error", text: `Couldn't remove “${title}”: ${err}` });
      return;
    }
    setNotice({ kind: "ok", text: `Admin copy of “${title}” removed.` });
    await after(`Removed Admin copy of “${title}”`);
  };

  const orphans = rows ? orphanedPulledRows(rows, cmsRows) : [];

  return (
    <section aria-labelledby="portal-releases-title" className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="portal-releases-title" className="text-2xl font-semibold tracking-tight">
            From Artist Tools
          </h2>
          <p className="mt-1 max-w-2xl text-[15px] leading-6 text-white/70">
            Artist Tools → Admin → main site. Pull approved, scheduled and live releases into
            this Admin; the pulled copy above is the one meltedmindzrecords.com serves, with its
            Artist Tools cover. Re-pulling refreshes title, artist, date, cover and listen links
            and keeps your Admin edits (featured, order, descriptions, pre-save, visibility).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!pullAvailable || busy !== "" || !rows?.length}
            onClick={() => pull(null, "all releases")}
            className="admin-btn admin-btn-primary"
          >
            {busy === "all" ? "Pulling…" : "Pull all from Artist Tools"}
          </button>
          <a href={ARTIST_TOOLS_RELEASES_URL} target="_blank" rel="noopener noreferrer" className="admin-btn">
            Open Artist Tools releases ↗
          </a>
        </div>
      </div>

      {!pullAvailable && rows !== null && !error && (
        <p className="mt-6 rounded-2xl border border-amber-300/30 bg-amber-400/10 p-5 text-[15px] text-amber-100" role="status">
          Pulling is not switched on yet: run <code>supabase/admin-pull-migration.sql</code> in
          the Supabase SQL Editor (project zgjadklledqbldrmyymy), then reload. Until then these
          releases show on the main site automatically and are read-only here.
        </p>
      )}
      {notice && (
        <p
          className={`mt-6 rounded-2xl border p-5 text-[15px] ${notice.kind === "ok" ? "border-emerald-300/30 bg-emerald-400/10 text-emerald-100" : "border-red-400/30 bg-red-500/10 text-red-100"}`}
          role={notice.kind === "ok" ? "status" : "alert"}
        >
          {notice.text}
        </p>
      )}

      {rows === null ? (
        <p className="mt-8 text-white/70" role="status">Loading Artist Tools releases…</p>
      ) : error ? (
        <p className="mt-8 rounded-2xl border border-red-400/30 bg-red-500/10 p-6 text-[15px] text-red-100" role="alert">
          Couldn&apos;t load Artist Tools releases: {error}. The releases above are unaffected.
        </p>
      ) : rows.length === 0 && orphans.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-white/20 p-10 text-center text-white/70">
          No Artist Tools releases are approved and scheduled yet. When one is, pull it in here
          and it goes to the main site from Admin.
        </div>
      ) : (
        <>
          {rows.length > 0 && (
            <ul className="mt-8 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
              {rows.map((r) => {
                const state = portalPullState(r, cmsRows);
                const cms = linkedCmsRow(r, cmsRows);
                const duplicate = state === "not-pulled" && portalReleaseDuplicatesCms(r, cmsRows);
                const siteSlug = cms ? String(cms.slug ?? r.slug) : r.slug;
                return (
                  <li key={r.id} className="flex items-center gap-3 p-3 sm:gap-4 sm:p-4">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white/5 sm:h-16 sm:w-16">
                      {r.coverUrl ? (
                        <img src={r.coverUrl} alt="" className="h-full w-full object-cover" />
                      ) : cms?.cover_url ? (
                        <img src={String(cms.cover_url)} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[11px] text-white/40">No cover</div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 break-words text-[15px] font-semibold leading-5 sm:text-[16px]">{r.title}</p>
                      <p className="truncate text-[13px] text-white/60">
                        {[r.artist, r.type, r.releaseDate].filter(Boolean).join(" · ")}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-2">
                        <span className="rounded-full bg-[#ff5a1f] px-2 py-0.5 text-[12px] font-medium text-black">From Artist Tools</span>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[12px] font-medium text-white/80">{r.status}</span>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[12px] font-medium text-white/80">{STATE_LABEL[state]}</span>
                        {duplicate && (
                          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[12px] font-medium text-white/80">
                            Matches an Admin release — pull links them, no duplicate
                          </span>
                        )}
                        {!r.coverUrl && (
                          <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[12px] font-medium text-amber-100">
                            No public cover in Artist Tools yet
                          </span>
                        )}
                      </div>
                      {state !== "pulled-hidden" && (
                        <a
                          href={`${PUBLIC_SITE_URL}/releases/${siteSlug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-block text-[13px] text-[#ff8a5c] underline-offset-4 hover:underline"
                        >
                          View on site ↗<span className="sr-only"> ({r.title})</span>
                        </a>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col gap-2">
                      <button
                        type="button"
                        disabled={!pullAvailable || busy !== ""}
                        onClick={() => pull(r.id, `“${r.title}”`)}
                        className="admin-btn admin-btn-sm"
                        aria-label={`${state === "not-pulled" ? "Pull" : "Re-pull"} ${r.title} from Artist Tools`}
                      >
                        {busy === `pull-${r.id}`
                          ? "Pulling…"
                          : state === "not-pulled"
                            ? "Pull into Admin"
                            : state === "update-available"
                              ? "Pull update"
                              : "Re-pull"}
                      </button>
                      <a
                        href={ARTIST_TOOLS_RELEASES_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="admin-btn admin-btn-sm"
                        aria-label={`Edit ${r.title} in Artist Tools`}
                      >
                        Edit in Artist Tools ↗
                      </a>
                      {cms?.id && cms.visible !== false && (
                        <button
                          type="button"
                          disabled={busy !== ""}
                          onClick={() => unpublish(cms.id!, r.title)}
                          className="admin-btn admin-btn-sm"
                          aria-label={`Unpublish ${r.title} from the main site`}
                        >
                          {busy === `unpublish-${cms.id}` ? "Unpublishing…" : "Unpublish"}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {orphans.length > 0 && (
            <div className="mt-8">
              <h3 className="text-lg font-semibold tracking-tight">Pulled, but no longer approved in Artist Tools</h3>
              <p className="mt-1 max-w-2xl text-[15px] leading-6 text-white/70">
                These Admin copies were pulled earlier, but Artist Tools no longer lists them as
                approved, scheduled or live. Nothing was auto-deleted — unpublish or remove each
                one when you are ready.
              </p>
              <ul className="mt-4 divide-y divide-white/10 overflow-hidden rounded-2xl border border-amber-300/20 bg-amber-400/[0.04]">
                {orphans.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 p-3 sm:gap-4 sm:p-4">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white/5 sm:h-16 sm:w-16">
                      {r.cover_url ? (
                        <img src={String(r.cover_url)} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[11px] text-white/40">No cover</div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 break-words text-[15px] font-semibold leading-5 sm:text-[16px]">{String(r.title ?? "(untitled)")}</p>
                      <p className="truncate text-[13px] text-white/60">
                        {[r.artist, r.type, r.release_date].filter(Boolean).join(" · ")}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-2">
                        <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[12px] font-medium text-amber-100">
                          Moved back in Artist Tools
                        </span>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[12px] font-medium text-white/80">
                          {r.visible === false ? "Hidden from main site" : "Still on main site from Admin"}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                      {r.id && r.visible !== false && (
                        <button
                          type="button"
                          disabled={busy !== ""}
                          onClick={() => unpublish(r.id!, String(r.title ?? "release"))}
                          className="admin-btn admin-btn-sm"
                        >
                          {busy === `unpublish-${r.id}` ? "Unpublishing…" : "Unpublish"}
                        </button>
                      )}
                      {r.id && (
                        <button
                          type="button"
                          disabled={busy !== ""}
                          onClick={() => remove(r.id!, String(r.title ?? "release"))}
                          className="admin-btn admin-btn-danger admin-btn-sm"
                        >
                          {busy === `remove-${r.id}` ? "Removing…" : "Remove Admin copy"}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
