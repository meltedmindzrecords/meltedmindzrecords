"use client";

import { useEffect, useState } from "react";

import {
  DEFAULT_LINK_ORDER,
  LINK_BIO_KEYS,
  LINK_BIO_LABELS,
  LINK_BIO_THEME_DESCRIPTIONS,
  LINK_BIO_THEME_LABELS,
  LINK_BIO_THEMES,
  normalizeLinkOrder,
  normalizeTheme,
  type LinkBioKey,
  type LinkBioTheme,
} from "@/lib/linkBio";
import { PUBLIC_SITE_URL } from "@/lib/site";

import { useAdmin } from "./AdminShell";

type Item = { key: LinkBioKey; visible: boolean };

type Status = "loading" | "ready" | "missing-table" | "error";

/** True when a Supabase error means the settings table isn't there yet. */
function isMissingTable(error: { code?: string; message?: string }): boolean {
  return (
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    /could not find the table|does not exist/i.test(error.message ?? "")
  );
}

function defaultItems(): Item[] {
  return DEFAULT_LINK_ORDER.map((key) => ({ key, visible: true }));
}

function isDefault(items: Item[], theme: LinkBioTheme): boolean {
  return (
    theme === "midnight" &&
    items.length === LINK_BIO_KEYS.length &&
    items.every((item, i) => item.key === LINK_BIO_KEYS[i] && item.visible)
  );
}

/**
 * "Link in Bio" section inside the artist editor in /admin.
 *
 * The label edits the same settings row the artist edits in the Artist
 * Portal (public.artist_link_bio_settings); last write wins. Saving the
 * default look deletes the row, which is the same as the default.
 * Writes go through the same signed-in browser Supabase client as the
 * artist edits above — no service key, no new API route.
 */
export default function LinkBioEditor({
  artistId,
  slug,
  urls,
}: {
  artistId: number;
  slug: string;
  /** The artist's link URLs on file (from the fields above), keyed by link slot. */
  urls: Partial<Record<LinkBioKey, string | null>>;
}) {
  const { supabase, refreshSite } = useAdmin();
  const [status, setStatus] = useState<Status>("loading");
  const [loadError, setLoadError] = useState("");
  const [items, setItems] = useState<Item[]>(defaultItems);
  const [theme, setTheme] = useState<LinkBioTheme>("midnight");
  const [hasRow, setHasRow] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("artist_link_bio_settings")
        .select("link_order,theme")
        .eq("artist_id", artistId)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        if (isMissingTable(error)) setStatus("missing-table");
        else {
          setStatus("error");
          setLoadError(error.message);
        }
        return;
      }
      const order = normalizeLinkOrder(data?.link_order ?? null);
      const visible = order ?? [...LINK_BIO_KEYS];
      const hidden = LINK_BIO_KEYS.filter((k) => !visible.includes(k));
      setItems([
        ...visible.map((key) => ({ key, visible: true })),
        ...hidden.map((key) => ({ key, visible: false })),
      ]);
      setTheme(normalizeTheme(data?.theme));
      setHasRow(!!data);
      setStatus("ready");
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, artistId]);

  const move = (index: number, dir: -1 | 1) => {
    const to = index + dir;
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(to, 0, item!);
    setItems(next);
    setDirty(true);
    setNotice(null);
  };

  const toggle = (key: LinkBioKey) => {
    setItems((prev) => prev.map((item) => (item.key === key ? { ...item, visible: !item.visible } : item)));
    setDirty(true);
    setNotice(null);
  };

  const save = async () => {
    setSaving(true);
    setNotice(null);
    setConfirmReset(false);
    const linkOrder = items.filter((i) => i.visible).map((i) => i.key);
    // The default look needs no row: save it by removing the row (if
    // there is one), exactly like Reset. Anything else is upserted.
    const { error } = isDefault(items, theme)
      ? hasRow
        ? await supabase.from("artist_link_bio_settings").delete().eq("artist_id", artistId)
        : { error: null }
      : await supabase.from("artist_link_bio_settings").upsert(
          {
            artist_id: artistId,
            link_order: linkOrder,
            theme,
            updated_by: "label",
            updated_at: new Date().toISOString(),
          },
          { onConflict: "artist_id" },
        );
    setSaving(false);
    if (error) {
      setNotice({
        kind: "error",
        text: isMissingTable(error)
          ? "Link-in-bio settings aren't set up yet — run supabase/artist-link-bio-settings.sql in the Supabase SQL Editor first, then reload this page."
          : `Couldn't save: ${error.message}`,
      });
      return;
    }
    setHasRow(!isDefault(items, theme));
    setDirty(false);
    const live = await refreshSite();
    setNotice({
      kind: "ok",
      text: live
        ? "Saved. It's live on the link page now."
        : "Saved. The link page will show it within a minute.",
    });
  };

  const reset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setResetting(true);
    setNotice(null);
    const { error } = await supabase
      .from("artist_link_bio_settings")
      .delete()
      .eq("artist_id", artistId);
    setResetting(false);
    setConfirmReset(false);
    if (error) {
      setNotice({
        kind: "error",
        text: isMissingTable(error)
          ? "Link-in-bio settings aren't set up yet — run supabase/artist-link-bio-settings.sql in the Supabase SQL Editor first, then reload this page."
          : `Couldn't reset: ${error.message}`,
      });
      return;
    }
    setItems(defaultItems());
    setTheme("midnight");
    setHasRow(false);
    setDirty(false);
    const live = await refreshSite();
    setNotice({
      kind: "ok",
      text: live
        ? "Reset to the default look. It's live on the link page now."
        : "Reset to the default look. The link page will show it within a minute.",
    });
  };

  if (status === "loading") {
    return (
      <div>
        <h3 className="text-lg font-semibold">Link in Bio</h3>
        <p className="mt-2 text-[14px] text-white/60" role="status">Loading link settings…</p>
      </div>
    );
  }

  if (status === "missing-table") {
    return (
      <div>
        <h3 className="text-lg font-semibold">Link in Bio</h3>
        <p className="mt-2 rounded-xl bg-amber-500/10 px-4 py-3 text-[14px] leading-6 text-amber-100" role="alert">
          Link-in-bio settings aren&apos;t set up yet. Run{" "}
          <code>supabase/artist-link-bio-settings.sql</code> in the Supabase
          SQL Editor first, then reload this page.
        </p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div>
        <h3 className="text-lg font-semibold">Link in Bio</h3>
        <p className="mt-2 text-[14px] text-red-300" role="alert">Couldn&apos;t load link settings: {loadError}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold">Link in Bio</h3>
        {slug && (
          <a
            href={`${PUBLIC_SITE_URL}/links/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] text-[#ff8a5c] underline-offset-4 hover:underline"
          >
            View link page ↗
          </a>
        )}
      </div>
      <p className="mt-1 text-[13px] leading-5 text-white/60">
        How this artist&apos;s page at meltedmindzrecords.com/links/{slug}{" "}
        looks. The artist can change the same settings in the Artist Portal
        — the last save wins. Saved separately from the artist details
        above.
      </p>

      {notice && (
        <p
          role="status"
          className={`mt-4 rounded-xl px-4 py-3 text-[14px] ${
            notice.kind === "ok" ? "bg-emerald-500/15 text-emerald-100" : "bg-red-500/15 text-red-100"
          }`}
        >
          {notice.text}
        </p>
      )}

      <ul className="mt-4 divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10">
        {items.map((item, i) => {
          const hasUrl = !!urls[item.key];
          return (
            <li
              key={item.key}
              className={`flex items-center gap-3 p-3 ${item.visible ? "" : "opacity-55"}`}
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={item.visible}
                  onChange={() => toggle(item.key)}
                  aria-label={`Show ${LINK_BIO_LABELS[item.key]} on the link page`}
                  className="h-5 w-5 shrink-0 accent-[#ff5a1f]"
                />
                <span className="min-w-0">
                  <span className="block text-[15px] font-medium">
                    {LINK_BIO_LABELS[item.key]}
                    {!item.visible && <span className="ml-2 text-[12px] font-normal text-white/50">Hidden</span>}
                  </span>
                  <span className="block truncate text-[13px] text-white/60">
                    {hasUrl ? "Link on file" : "No link on file — add the URL above"}
                  </span>
                </span>
              </label>
              <span className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label={`Move ${LINK_BIO_LABELS[item.key]} up`}
                  className="admin-arrow"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === items.length - 1}
                  aria-label={`Move ${LINK_BIO_LABELS[item.key]} down`}
                  className="admin-arrow"
                >
                  ↓
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[13px] text-white/60">
        Untick a link to hide it; use the arrows to reorder. Only links with a
        URL on file show on the page.
      </p>

      <fieldset className="mt-6">
        <legend className="text-[14px] font-medium">Look</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          {LINK_BIO_THEMES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTheme(t);
                setDirty(true);
                setNotice(null);
              }}
              aria-pressed={theme === t}
              className={`rounded-xl border p-3 text-left transition ${
                theme === t ? "border-[#ff5a1f] bg-white/[0.06]" : "border-white/10 bg-white/[0.02] hover:border-white/30"
              }`}
            >
              <span
                aria-hidden="true"
                className="flex h-16 flex-col justify-center gap-1.5 rounded-lg p-2"
                style={{
                  background:
                    t === "midnight" ? "#000" : t === "molten" ? "#ff3d2e" : "#F2EFE8",
                }}
              >
                <span
                  className="block h-2.5 w-full rounded-sm"
                  style={{ background: t === "midnight" ? "#ff3d2e" : "#000" }}
                />
                <span
                  className="block h-2.5 w-full rounded-sm border"
                  style={{
                    background: "transparent",
                    borderColor: t === "midnight" ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)",
                  }}
                />
              </span>
              <span className="mt-2 block text-[14px] font-medium">{LINK_BIO_THEME_LABELS[t]}</span>
              <span className="mt-0.5 block text-[13px] leading-5 text-white/60">
                {LINK_BIO_THEME_DESCRIPTIONS[t]}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={save}
          disabled={saving || !dirty}
          className="admin-btn admin-btn-primary"
        >
          {saving ? "Saving…" : "Save link settings"}
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={resetting || (!hasRow && !dirty)}
          className="admin-btn admin-btn-danger"
        >
          {resetting
            ? "Resetting…"
            : confirmReset
              ? "Click again to confirm reset"
              : "Reset to default"}
        </button>
      </div>
    </div>
  );
}
