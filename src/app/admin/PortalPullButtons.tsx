"use client";

import { useState } from "react";

import { newPortalReleases } from "@/lib/portalReleases";

import { useAdmin } from "./AdminShell";
import type { Row } from "./cms";
import { fetchPortalAdminReleases, pullPortalReleases } from "./portalReleases";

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
  onChanged,
}: {
  cmsRows: Row[];
  onChanged?: (verb: string) => Promise<void>;
}) {
  const { supabase } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const pullAll = async () => {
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
    const fresh = newPortalReleases(fetched.rows, cmsRows);
    const skipped = fetched.rows.length - fresh.length;
    if (fresh.length === 0) {
      setBusy(false);
      setNotice({
        kind: "ok",
        text:
          fetched.rows.length === 0
            ? "No Artist Tools releases are approved and scheduled yet — nothing to pull."
            : `No new releases to pull — all ${fetched.rows.length} Artist Tools release${fetched.rows.length === 1 ? " is" : "s are"} already in Admin. Nothing was duplicated.`,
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
          disabled={busy}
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
    </div>
  );
}
