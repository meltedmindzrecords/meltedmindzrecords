"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { LinkIcon } from "@/components/Icons";
import { openCookiePreferences } from "@/lib/cookie-consent";
import { ARTIST_TOOLS_URL, CONTACT_EMAIL, GET_SIGNED_URL, SHOP_URL, labelSocials } from "@/lib/site";
import type { SiteChrome } from "@/lib/settingsSchema";

const explore = [
  { href: "/artists", label: "Artists" },
  { href: "/releases", label: "Releases" },
  { href: SHOP_URL, label: "Shop" },
  { href: "/news", label: "News" },
  { href: "/about", label: "About" },
];

const company = [
  { href: "/contact", label: "Contact" },
  { href: "/careers", label: "Careers" },
  { href: "/internships", label: "Internships" },
];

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
  const toolsUrl = chrome?.artistToolsUrl ?? ARTIST_TOOLS_URL;
  const contactEmail = chrome?.contactEmail ?? CONTACT_EMAIL;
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
  // Artist pages carry their own artist-specific mailing form; showing the
  // footer form immediately after it would duplicate the same fields.
  const showNewsletter = !/^\/artists\/[^/]+$/.test(pathname ?? "");
  return (
    <footer className="border-t border-white/15 bg-black text-white">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-10">
        {/* Newsletter */}
        {showNewsletter && (
        <div id="newsletter" className="relative grid gap-14 py-24 lg:min-h-[86svh] lg:grid-cols-2 lg:items-center lg:py-32">
          <span aria-hidden="true" className="mono absolute right-[8%] top-16 hidden text-white/35 lg:block">×</span>
          <span aria-hidden="true" className="mono absolute bottom-24 left-[46%] hidden text-white/35 lg:block">×</span>
          <span aria-hidden="true" className="mono absolute right-[38%] top-[58%] hidden text-molten/70 lg:block">×</span>
          <div>
            <p className="mono text-[11px] uppercase tracking-[0.28em] text-white/60">① Mailing list</p>
            <h2 className="grotesk mt-6 text-[2.8rem] leading-[1.05] sm:text-[3.6rem]">
              Innovate.
              <br />
              Inspire.
              <br />
              Amplify.
            </h2>
            <p className="mt-6 max-w-md text-base leading-7 text-white/80">
              New music, drops and label news from the roster. No spam.
            </p>
          </div>
          <div>

          {state === "done" ? (
            <p className="mt-6 max-w-md text-white/70">
              {doneMessage || "You’re in. New releases and label news will land in your inbox."}
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-7 w-full max-w-xl">
              <div className="flex flex-col gap-3 sm:flex-row">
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
                  className="w-full min-w-0 border border-white/40 bg-white/10 px-4 py-3.5 text-base text-white outline-none placeholder:text-white/80 focus:border-white"
                />
                <button
                  type="submit"
                  disabled={state === "loading"}
                  className="mono shrink-0 border border-white px-6 py-3.5 text-[11px] uppercase tracking-[0.18em] text-white transition hover:bg-white hover:text-black disabled:opacity-50"
                >
                  {state === "loading" ? "Joining…" : "Sign up"}
                </button>
              </div>
              <label className="mt-4 flex items-start gap-3 text-left text-xs leading-relaxed text-white/70">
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
                  <Link href="/privacy-policy" className="underline hover:text-white">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {state === "error" && <p className="mt-3 text-sm text-white">{error}</p>}
            </form>
          )}
          </div>
        </div>
        )}

        <div aria-hidden="true" className="select-none overflow-hidden border-t border-white/15 pt-10">
          <p className="display footer-wordmark">Melted Mindz Records</p>
        </div>

        {/* Directory: Explore / Company / Connect */}
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h3 className="mono text-[11px] uppercase tracking-[0.2em] text-white/60">Explore</h3>
            <ul className="mt-4 space-y-2.5">
              {explore.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="caps inline-flex min-h-11 items-center text-[13px] text-white/85 hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mono text-[11px] uppercase tracking-[0.2em] text-white/60">Company</h3>
            <ul className="mt-4 space-y-2.5">
              {company.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="caps inline-flex min-h-11 items-center text-[13px] text-white/85 hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={toolsUrl} className="caps inline-flex min-h-11 items-center text-[13px] text-white/85 hover:text-white">
                  For Artists
                </a>
              </li>
              <li>
                <a
                  href={demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="caps inline-flex min-h-11 items-center text-[13px] text-white/85 hover:text-white"
                >
                  Get Signed
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mono text-[11px] uppercase tracking-[0.2em] text-white/60">Industry</h3>
            <ul className="mt-4 space-y-2.5">
              {[
                { href: "/contact", label: "Press" },
                { href: "/contact", label: "Sync & licensing" },
                { href: "/contact", label: "Partnerships" },
                { href: "/contact", label: "Artist submissions" },
              ].map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="caps inline-flex min-h-11 items-center text-[13px] text-white/85 hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mono text-[11px] uppercase tracking-[0.2em] text-white/60">Connect</h3>
            <ul className="mt-2">
              {socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mono inline-flex min-h-11 items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-white/85 transition hover:text-white"
                  >
                    <LinkIcon label={s.label} />
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
            {contactEmail && (
              <a href={`mailto:${contactEmail}`} className="mt-4 block text-[15px] text-white/80 hover:text-white">
                {contactEmail}
              </a>
            )}
          </div>
        </div>

        {/* Bottom bar: brand + legal */}
        <div className="flex flex-col items-center gap-4 border-t border-white/15 py-6 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-3">
            <Image
              src="/logo/Melted.Mindz.Records-Logo.jpg"
              alt="Melted Mindz Records"
              width={150}
              height={150}
              className="h-9 w-9 rounded-full object-cover"
            />
            <p className="mono text-[10px] uppercase tracking-[0.12em] text-white/65">
              © {new Date().getFullYear()} {footerText}
            </p>
          </div>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            {legal.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="mono inline-flex min-h-11 items-center text-[10px] uppercase tracking-[0.12em] text-white/70 hover:text-white">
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
                className="mono inline-flex min-h-11 items-center text-[10px] uppercase tracking-[0.12em] text-white/70 hover:text-white"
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
