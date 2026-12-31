/*
 * Shared normalisation for untyped Supabase rows (Record<string, unknown>).
 * One implementation for the public content layer and the Admin portal
 * release mapping, so a value means the same thing on both sides.
 * Pure and dependency-free: unit-tested in scripts/portal-releases.test.mjs.
 */

/** A trimmed non-empty string, else the fallback. */
export function str(v: unknown, fallback = ""): string {
  return typeof v === "string" && v.trim() !== "" ? v.trim() : fallback;
}

/** A trimmed non-empty string, else null. */
export function opt(v: unknown): string | null {
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
}

/** A Supabase bigint id as a number, or null when it isn't one. */
export function numId(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && /^\d+$/.test(v.trim())) return Number(v.trim());
  return null;
}

/** "Still With Me!" -> "still-with-me". */
export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * A public-safe URL: https:// absolute, or a site-relative path.
 * Anything else (javascript:, data:, http:, protocol-relative) is
 * rejected to null, so a bad CMS/portal value can never reach a
 * public href or image src.
 */
export function optUrl(v: unknown): string | null {
  const value = opt(v);
  if (!value) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}
