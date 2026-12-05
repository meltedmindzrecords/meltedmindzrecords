/**
 * Cookie consent — Melted Mindz Records' own consent system.
 *
 * One consent record, stored in BOTH a cookie and localStorage so the
 * choice survives either one being cleared:
 *   { necessary: true, analytics: boolean, marketing: boolean,
 *     version: number, timestamp: string }
 *
 * - The banner shows ONLY when no valid record exists.
 * - Accept all / Reject all / Save preferences hide it immediately and
 *   persist the choice for 12 months.
 * - CONSENT_VERSION: bump this when the categories or the policy change
 *   in a way that needs everyone to choose again. A stored record whose
 *   version does not match is treated as "no consent" and the banner
 *   shows again.
 *
 * Gating contract (the extension point for tracking):
 *   - Any analytics or marketing script/embed added to the site later
 *     MUST check `hasConsent("analytics" | "marketing")` before loading,
 *     and listen with `onConsentChange()` so it can load/unload when a
 *     visitor changes their mind in preferences.
 *   - Today nothing is gated, because the site loads no analytics tool,
 *     no marketing pixel and no third-party embed at all (YouTube and
 *     Spotify are plain outbound links, not embeds). The toggles exist so
 *     the choice is recorded honestly before anything is ever added.
 */

export const CONSENT_VERSION = 1;

/** Cookie + localStorage key for the consent record. */
export const CONSENT_COOKIE_NAME = "mmr-cookie-consent";

/** 12 months, in seconds (cookie max-age). */
export const CONSENT_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

/** Fired on window after every save, with the new state as detail. */
export const CONSENT_CHANGED_EVENT = "mmr-cookie-consent-changed";

/** Fired on window to ask the banner component to open preferences. */
export const OPEN_PREFERENCES_EVENT = "mmr-open-cookie-preferences";

export type ConsentCategory = "analytics" | "marketing";

export type ConsentState = {
  /** Always true. Necessary cookies run the site and can't be off. */
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  /** CONSENT_VERSION at the time the choice was saved. */
  version: number;
  /** ISO timestamp of when the choice was saved. */
  timestamp: string;
};

export type ConsentPreferences = {
  analytics: boolean;
  marketing: boolean;
};

function isValidConsent(value: unknown): value is ConsentState {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    v.necessary === true &&
    typeof v.analytics === "boolean" &&
    typeof v.marketing === "boolean" &&
    typeof v.version === "number" &&
    typeof v.timestamp === "string"
  );
}

function parseConsent(raw: string | null): ConsentState | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(raw));
    if (!isValidConsent(parsed)) return null;
    // A record saved under an older version no longer counts: the
    // visitor chooses again under the new categories/policy.
    if (parsed.version !== CONSENT_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    new RegExp(`(?:^|;\\s*)${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=([^;]*)`),
  );
  return match ? match[1] ?? null : null;
}

/**
 * The saved consent record, or null when nothing valid is stored
 * (first visit, cleared storage, or a record from an older version).
 * Safe to call during render: returns null on the server.
 */
export function readConsent(): ConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(CONSENT_COOKIE_NAME);
    const fromStorage = parseConsent(stored);
    if (fromStorage) return fromStorage;
  } catch {
    // Storage unavailable (private mode, blocked) — fall through to the cookie.
  }
  return parseConsent(readCookie(CONSENT_COOKIE_NAME));
}

/**
 * Persist a choice (cookie + localStorage) and announce it. Returns the
 * saved record. "necessary" is always true and is not a choice.
 */
export function saveConsent(prefs: ConsentPreferences): ConsentState {
  const state: ConsentState = {
    necessary: true,
    analytics: prefs.analytics,
    marketing: prefs.marketing,
    version: CONSENT_VERSION,
    timestamp: new Date().toISOString(),
  };
  const encoded = encodeURIComponent(JSON.stringify(state));
  if (typeof document !== "undefined") {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie =
      `${CONSENT_COOKIE_NAME}=${encoded}; max-age=${CONSENT_MAX_AGE_SECONDS}` +
      `; path=/; SameSite=Lax${secure}`;
  }
  try {
    window.localStorage.setItem(CONSENT_COOKIE_NAME, JSON.stringify(state));
  } catch {
    // Storage unavailable — the cookie above still holds the choice.
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<ConsentState>(CONSENT_CHANGED_EVENT, { detail: state }),
    );
  }
  return state;
}

/**
 * Whether a category is currently allowed. Necessary is always true.
 * Returns false when no consent has been saved yet.
 */
export function hasConsent(category: ConsentCategory | "necessary"): boolean {
  if (category === "necessary") return true;
  return readConsent()?.[category] === true;
}

/** Subscribe to consent saves. Returns an unsubscribe function. */
export function onConsentChange(
  callback: (state: ConsentState) => void,
): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (event: Event) => {
    callback((event as CustomEvent<ConsentState>).detail);
  };
  window.addEventListener(CONSENT_CHANGED_EVENT, handler);
  return () => window.removeEventListener(CONSENT_CHANGED_EVENT, handler);
}

/** Ask the mounted consent banner to open the preferences modal. */
export function openCookiePreferences(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_PREFERENCES_EVENT));
}
