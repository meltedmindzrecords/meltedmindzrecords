"use client";

import { useCallback, useEffect, useState } from "react";

import { newPortalReleases } from "@/lib/portalReleases";

import { useAdmin } from "./AdminShell";
import type { Row } from "./cms";
import {
  fetchPortalAdminReleases,
  fetchSuppressedPortalReleases,
  pullPortalReleases,
  restorePortalRelease,
  type SuppressedPortalRelease,
} from "./portalReleases";

const ARTIST_TOOLS_RELEASES_URL =
  "https://artisttools.meltedmindzrecords.com/admin/releases";

/**
 * Top of Admin -> Releases: two buttons, nothing else.
 *
 * Theodore's shape (Dec 31, 2026): no "From Artist Tools" section and
 * no second release list -- one Admin list below, pulled releases in
 * it as normal Admin releases. "Pull all from Artist Tools" imports
 * only NEW releases (not already in Admin in any form: pulled rows and
 * hand-made CMS copies are skipped and counted, never duplicated).
 */
export default function PortalPullButtons({
  cmsRows,
  loadError = "",
  onChanged,
}: {
  /** Null until the Admin list has loaded successfully. Pulling
   *  against an empty/stale list would treat every portal release as
   *  new and re-import duplicates, so pull stays disabled until the
   *  real CMS rows are known. */
  cmsRows: Row[] | null;
  loadError?: string;
  onChanged?: (verb: string) => Promise<void>;
}) {
  const { supabase } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [removed, setRemoved] = useState<SuppressedPortalRelease[]>([]);
  const [restoring, setRestoring] = useState<number | null>(null);

  const loadRemoved = useCallback(async () => {
    setRemoved(await fetchSuppressedPortalReleases(supabase));
  }, [supabase]);

  useEffect(() => {
    loadRemoved();
  }, [loadRemoved]);

  const restore = async (r: SuppressedPortalRelease) => {
    setRestoring(r.portal_release_id);
    const error = await restorePortalRelease(supabase, r.portal_release_id);
    setRestoring(null);
    if (error) {
      setNotice({ kind: "error", text: `Couldn't restore: ${error}` });
      return;
    }
    setNotice({
      kind: "ok",
      text: `Restored “${r.title ?? "release"}” — pull again to bring it back into Admin, or it shows on the main site from Artist Tools.`,
    });
    await loadRemoved();
    if (onChanged) await onChanged("Restored a removed Artist Tools release");
  };

  const pullReady = cmsRows !== null && loadError === "";
  const pullAll = async () => {
    if (!pullReady) {
      setNotice({
        kind: "error",
        text: "The Admin release list hasn't loaded yet — wait for it (or fix the load error above) before pulling, so nothing duplicates.",
      });
      return;
    }
    setBusy(true);
    setNotice(null);
    const fetched = await fetchPortalAdminReleases(supabase);
    if (fetched.error) {
      setBusy(false);
      setNotice({ kind: "error", text: `Couldn't check Artist Tools: ${fetched.error}` });
      return;
    }
    if (!fetched.pullAvailable) {
      setBusy(false);
      setNotice({
        kind: "error",
        text: "Pulling is not switched on yet: run supabase/admin-pull-migration.sql in the Supabase SQL Editor (project zgjadklledqbldrmyymy), then try again.",
      });
      return;
    }
    const fresh = newPortalReleases(fetched.rows, cmsRows ?? []);
    const removedCount = fetched.rows.filter((r) => r.suppressed).length;
    const skipped = fetched.rows.length - fresh.length - removedCount;
    if (fresh.length === 0) {
      setBusy(false);
      setNotice({
        kind: "ok",
        text:
          fetched.rows.length === 0
            ? "No Artist Tools releases are approved and scheduled yet — nothing to pull."
            : `No new releases to pull — ${skipped} already in Admin${removedCount ? `, ${removedCount} removed and staying removed` : ""}. Nothing was duplicated.`,
      });
      return;
    }
    let imported = 0;
    const failures: string[] = [];
    for (const r of fresh) {
      const { summary, error } = await pullPortalReleases(supabase, r.id);
      if (error || !summary) failures.push(`“${r.title}”: ${error}`);
      else imported += summary.imported + summary.updated;
    }
    setBusy(false);
    setNotice(
      failures.length > 0
        ? {
            kind: "error",
            text: `Pulled ${imported} new release${imported === 1 ? "" : "s"}; ${skipped} already in Admin skipped. Couldn't pull ${failures.join("; ")}`,
          }
        : {
            kind: "ok",
            text: `Pulled ${imported} new release${imported === 1 ? "" : "s"} from Artist Tools; ${skipped} already in Admin skipped — no duplicates. They are in the list below and on the main site.`,
          }
    );
    if (onChanged) await onChanged("Pulled new releases from Artist Tools");
  };

  return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || !pullReady}
          onClick={pullAll}
          className="admin-btn admin-btn-primary"
        >
          {busy ? "Pulling…" : "Pull all from Artist Tools"}
        </button>
        <a
          href={ARTIST_TOOLS_RELEASES_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="admin-btn"
        >
          Open Artist Tools releases ↗
        </a>
      </div>
      {notice && (
        <p
          className={`mt-4 rounded-2xl border p-4 text-[15px] ${notice.kind === "ok" ? "border-emerald-300/30 bg-emerald-400/10 text-emerald-100" : "border-red-400/30 bg-red-500/10 text-red-100"}`}
          role={notice.kind === "ok" ? "status" : "alert"}
        >
          {notice.text}
        </p>
      )}
      {removed.length > 0 && (
        <details className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
          <summary className="cursor-pointer text-[15px] font-medium text-white/80">
            Removed from the website ({removed.length}) — deleted in Admin, staying deleted
          </summary>
          <ul className="mt-3 space-y-2">
            {removed.map((r) => (
              <li
                key={r.portal_release_id}
                className="flex flex-wrap items-center justify-between gap-2 text-[15px] text-white/70"
              >
                <span>
                  “{r.title ?? "Untitled"}”{r.artist ? ` — ${r.artist}` : ""}
                </span>
                <button
                  type="button"
                  disabled={restoring === r.portal_release_id}
                  onClick={() => restore(r)}
                  className="admin-btn admin-btn-sm"
                >
                  {restoring === r.portal_release_id ? "Restoring…" : "Restore"}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
