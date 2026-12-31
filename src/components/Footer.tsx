"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { openCookiePreferences } from "@/lib/cookie-consent";
import { GET_SIGNED_URL, labelSocials } from "@/lib/site";
import type { SiteChrome } from "@/lib/settingsSchema";

/**
 * Rebellion-system footer: one full-height paper poster, not a
 * directory. Slash ornaments top, circled-① + slogan stacked one word
 * per line at ~18%, scattered × marks, a molten heat disc as the
 * signature object at centre, the newsletter form folded into the
 * poster, and a lean bottom row (Artists / About / Contact,
 * spelled-out Instagram, outlined Get signed CTA). No Shop and no
 * For Artists link: the public site is exactly Home / Artists /
 * About / Contact + Instagram (Artist Tools is backend infra).
 * Tiny grey mono copyright + legal row along the bottom edge.
 * Phone (≤480px) inverts to the black poster: centred, 104/21/50
 * padding, ~333px heat disc, spelled Instagram deep in the stack,
 * full-width underline newsletter (globals.css .rebellion-footer-*).
 */

const legal = [
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms-of-use", label: "Terms of Use" },
  { href: "/cookie-policy", label: "Cookie Policy" },
  { href: "/dmca", label: "DMCA" },
  { href: "/accessibility", label: "Accessibility" },
  { href: "/do-not-sell", label: "Do Not Sell or Share My Personal Information" },
];

export default function Footer({ chrome }: { chrome?: SiteChrome }) {
  const socials = chrome?.socials ?? labelSocials;
  const demoUrl = chrome?.demoUrl ?? GET_SIGNED_URL;
  const footerText = chrome?.footerText ?? "Melted Mindz Records. Birmingham, Alabama.";
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [doneMessage, setDoneMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setState("loading");
    setError("");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, marketingConsent }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Something went wrong");
      setDoneMessage(typeof data.message === "string" && /already/i.test(data.message) ? data.message : "");
      setState("done");
      setEmail("");
      setMarketingConsent(false);
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  // The website editor (/admin) has no site footer.
  if (pathname?.startsWith("/admin")) return null;
  // Artists live in the roster panel only (no standalone artist
  // pages), so the poster newsletter shows on every public page.

  const instagram =
    socials.find((s) => /instagram/i.test(s.label)) ??
    labelSocials.find((s) => /instagram/i.test(s.label));

  const leanLinks = [
    { href: "/artists", label: "Artists" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ];

  return (
    <footer className="paper rebellion-footer relative overflow-hidden text-[var(--ink)]">
      <div className="rebellion-footer-inner relative flex min-h-[100svh] flex-col px-5 pb-6 pt-7 sm:px-10">
        {/* Slash ornaments along the top edge. */}
        <div aria-hidden="true" className="rebellion-footer-slashes mono flex select-none items-start justify-between text-[13px] tracking-[0.35em] text-[rgba(17,17,17,0.45)]">
          <span>{"///////"}</span>
          <span className="hidden sm:inline">{"\\\\\\"}</span>
        </div>

        {/* Scattered × marks. */}
        <span aria-hidden="true" className="mono absolute right-[12%] top-[18%] hidden select-none text-[rgba(17,17,17,0.4)] sm:block">×</span>
        <span aria-hidden="true" className="mono absolute left-[46%] top-[64%] hidden select-none text-[rgba(17,17,17,0.4)] lg:block">×</span>
        <span aria-hidden="true" className="mono absolute right-[30%] top-[38%] hidden select-none text-[var(--molten)] lg:block">×</span>
        <span aria-hidden="true" className="mono absolute bottom-[26%] left-[6%] hidden select-none text-[rgba(17,17,17,0.4)] sm:block">×</span>

        {/* Slogan block at ~18% (col 3), newsletter folded into the
            poster opposite it (col 9) so the centred disc sits in
            clear space between them. Stacked on mobile. */}
        <div id="newsletter" className="rebellion-footer-main relative z-10 scroll-mt-8 lg:grid lg:flex-1 lg:grid-cols-12 lg:items-start">
          <div className="rebellion-footer-slogan lg:col-start-3 lg:col-span-3 lg:pt-[9vh]">
            <p className="mono text-[13px] tracking-[0.1em]">①</p>
            <h2 className="rebellion-footer-headline grotesk mt-4 text-[40px] leading-[1.08]">
              <span className="block">Innovate.</span>
              <span className="block">Inspire.</span>
              <span className="block">Amplify.</span>
            </h2>
          </div>

          <div className="rebellion-footer-newsletter mt-10 max-w-md lg:col-start-9 lg:col-span-3 lg:mt-0 lg:max-w-none lg:pt-[9vh]">
                <p className="mono text-[11px] uppercase tracking-[0.22em] text-[rgba(17,17,17,0.6)]">
                  Mailing list
                </p>
                <p className="mt-3 text-[15px] leading-6 text-[rgba(17,17,17,0.78)]">
                  New music, drops and label news from the roster. No spam.
                </p>
                {state === "done" ? (
                  <p className="mt-6 text-[15px] leading-6" role="status">
                    {doneMessage || "You’re in. New releases and label news will land in your inbox."}
                  </p>
                ) : (
                  <form onSubmit={handleSubmit} className="rebellion-footer-form mt-5 w-full">
                    <div className="rebellion-footer-form-row flex items-end gap-4">
                      <div className="min-w-0 flex-1">
                        <label htmlFor="footer-email" className="sr-only">
                          Email address
                        </label>
                        <input
                          id="footer-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Email address"
                          className="field-underline text-[var(--ink)] placeholder:text-[rgba(17,17,17,0.45)]"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={state === "loading"}
                        className="rebellion-footer-submit rebellion-focus mono inline-flex min-h-11 shrink-0 items-center border border-[rgba(17,17,17,0.8)] px-5 text-[11px] uppercase tracking-[0.18em] transition-colors hover:bg-[var(--ink)] hover:text-[var(--paper)] disabled:opacity-50"
                      >
                        {state === "loading" ? "Joining…" : "Sign up"}
                      </button>
                    </div>
                    <label className="mt-4 flex items-start gap-3 text-left text-xs leading-relaxed text-[rgba(17,17,17,0.66)]">
                      <input
                        type="checkbox"
                        checked={marketingConsent}
                        onChange={(e) => setMarketingConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-molten"
                      />
                      <span>
                        Yes, email me news and marketing from Melted Mindz Records
                        about artists, releases, events, and exclusive content. See
                        our{" "}
                        <Link href="/privacy-policy" className="underline underline-offset-2 hover:text-[var(--ink)]">
                          Privacy Policy
                        </Link>
                        .
                      </span>
                    </label>
                    {state === "error" && (
                      <p className="mt-3 text-sm" role="alert">{error}</p>
                    )}
                  </form>
                )}
          </div>
        </div>

        {/* Signature object: molten heat disc, centred on the poster
            (in flow and smaller on mobile so it never covers the form). */}
        <div
          aria-hidden="true"
          className="rebellion-heat-disc rebellion-footer-disc pointer-events-none relative mx-auto my-12 h-44 w-44 shrink-0 rounded-full sm:h-56 sm:w-56 lg:absolute lg:left-1/2 lg:top-[44%] lg:my-0 lg:h-[300px] lg:w-[300px] lg:-translate-x-1/2 lg:-translate-y-1/2 xl:h-[340px] xl:w-[340px]"
        />

        {/* Lean bottom row: links left, spelled Instagram + CTA right. */}
        <div className="rebellion-footer-lean relative z-10 mt-16 flex flex-wrap items-center gap-x-8 gap-y-2 lg:mt-0">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap items-center gap-x-7">
              {leanLinks.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className="rebellion-focus mono inline-flex min-h-11 items-center text-[11px] uppercase tracking-[0.16em] underline-offset-4 hover:underline"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="rebellion-footer-cluster ml-auto flex items-center gap-7">
            {instagram && (
              <a
                href={instagram.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rebellion-footer-instagram rebellion-focus grotesk inline-flex min-h-11 items-center text-[15px] underline-offset-4 hover:underline"
              >
                Instagram
              </a>
            )}
            <a
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rebellion-focus mono inline-flex min-h-11 items-center border border-[rgba(17,17,17,0.8)] px-5 text-[11px] uppercase tracking-[0.18em] transition-colors hover:bg-[var(--ink)] hover:text-[var(--paper)]"
            >
              Get signed
            </a>
          </div>
        </div>

        {/* Copyright bottom-left + legal mono row. */}
        <div className="rebellion-footer-legal-row relative z-10 mt-2 flex flex-col gap-1 border-t border-[rgba(17,17,17,0.15)] pt-3 lg:flex-row lg:items-start lg:justify-between lg:gap-10">
          <p className="rebellion-footer-copyright mono inline-flex min-h-11 items-center text-[10px] uppercase tracking-[0.12em] text-[var(--mono-grey)] lg:shrink-0">
            © {new Date().getFullYear()} {footerText}
          </p>
          <ul className="rebellion-footer-legal flex flex-wrap items-center gap-x-5">
            {legal.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="rebellion-focus mono inline-flex min-h-11 items-center text-[10px] uppercase tracking-[0.12em] text-[var(--mono-grey)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
                >
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              {/* Re-opens the cookie preferences modal so a visitor can
                  change their choice after deciding (see CookieConsent). */}
              <button
                type="button"
                onClick={openCookiePreferences}
                className="rebellion-focus mono inline-flex min-h-11 items-center text-[10px] uppercase tracking-[0.12em] text-[var(--mono-grey)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
              >
                Cookie settings
              </button>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
