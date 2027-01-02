"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { openCookiePreferences } from "@/lib/cookie-consent";
import type { LinkBioTabFont } from "@/lib/linkBio";

/**
 * Tab-font classes, by the artist's chosen tab font. 'great-vibes' is
 * the Vanity default (Great Vibes script, 26px, as the page looks now).
 * The other three are the artist's own branding: clean sans (the
 * site's Inter Tight), bold display (the site's Roboto Flex) and
 * classic serif (Playfair Display). Sizes differ per face because the
 * same point size reads very differently across them — script at 26px
 * is the reference the others are sized against.
 */
const TAB_FONT_CLASSES: Record<
  LinkBioTabFont,
  { nav: string; menu: string; heading: string }
> = {
  "great-vibes": {
    nav: "font-script text-[26px] leading-none",
    menu: "font-script text-[28px] leading-none",
    heading: "font-script text-5xl leading-none",
  },
  sans: {
    nav: "font-sans text-[19px] font-semibold tracking-wide leading-none",
    menu: "font-sans text-[20px] font-semibold tracking-wide leading-none",
    heading: "font-sans text-4xl font-bold leading-none",
  },
  display: {
    nav: "font-display text-[22px] font-semibold tracking-[0.06em] leading-none",
    menu: "font-display text-[24px] font-semibold tracking-[0.06em] leading-none",
    heading: "font-display text-5xl leading-none",
  },
  serif: {
    nav: "font-serif text-[24px] italic leading-none",
    menu: "font-serif text-[26px] italic leading-none",
    heading: "font-serif text-5xl italic leading-none",
  },
};

/**
 * Vanity-style single-screen artist mini-site (client half).
 *
 * The page is one fixed full-viewport hero: the artist's own photo
 * full-bleed, no scroll, no sections below. Everything lives in the
 * navigation — Shop, Tour, Listen, Watch, Signup — over a transparent
 * header, with a thin legal footer bar at the very bottom. Tour and
 * Signup open slide-in panels from the right; Shop, Listen and Watch
 * link out in a new tab. There are no social icons or social links on
 * the page itself; the footer bar holds only the legal items plus a
 * Cookie Settings control.
 *
 * The server page decides WHICH nav items and footer links exist (from
 * the artist's URLs and link-in-bio settings); this component only
 * renders what it is given and never invents a link. Tour and Signup
 * are panels, not links — they show unless the artist hid that tab.
 * The tabs' font and text colour are the ARTIST's branding (tab_font /
 * tab_color in the settings); the theme chrome stays the label's look.
 */

export type LinksChrome = {
  /** Header wordmark + nav text (white on the photo, with a shadow). */
  navText: string;
  /** Mobile "Menu" button. */
  menuButton: string;
  /** Mobile menu panel (same five items, same order). */
  menuPanel: string;
  /** Thin footer bar overlaid at the bottom of the hero. */
  footerBar: string;
  /** Footer text links (Vanity: plain white, no underline — no classes needed). */
  footerLink: string;
  /** Slide-in panel shell (Tour / Signup). */
  panel: string;
  /** Panel heading ("Tour Dates", "Signup") — script font. */
  panelHeading: string;
  /** Panel body text. */
  panelText: string;
  /** Red X that closes a panel. */
  panelClose: string;
  /** Red "SIGN UP" button. */
  signupButton: string;
  /** Signup email input. */
  signupInput: string;
  /** Signup panel footer links. */
  panelFooterLink: string;
};

export type LinksHeroProps = {
  name: string;
  image: string;
  imageOptimizable: boolean;
  chrome: LinksChrome;
  /** The artist's chosen tab font ('great-vibes' = the Vanity look). */
  tabFont: LinkBioTabFont;
  /** The artist's brand colour for the tab text (#RRGGBB), or null = theme colours. */
  tabColor: string | null;
  /** Tour panel tab — false when the artist hid it. */
  showTour: boolean;
  /** Signup panel tab — false when the artist hid it. */
  showSignup: boolean;
  /** Outbound shop URL, when the artist has one and 'shop' is visible. */
  shopHref: string | null;
  /** Listen target: latest matched release, else first visible streaming URL. */
  listenHref: string | null;
  /** Outbound YouTube URL, when the artist has one and 'youtube' is visible. */
  watchHref: string | null;
};

type Panel = "tour" | "signup" | null;

/**
 * Footer legal items in the Vanity-model order. Each item links to its
 * real route where one exists on the site; items with no route render as
 * plain text — never a dead link, never an invented page. The site's
 * terms page is "Terms of Use" (there is no "Terms and Conditions"
 * page) and its do-not-sell page is titled "Do Not Sell or Share My
 * Personal Information", so the linked items use the site's actual
 * labels. Copyright is the label, never Sony.
 *
 * The look is Sony's footer on vanityband.com verbatim — 13px "forevs",
 * sans-serif, white on rgba(0,0,0,.6), "/" separators — with only the
 * company swapped to Melted Mindz Records. A "Cookie Settings" control
 * (opens the site's cookie preferences modal) is appended after the
 * six items, styled the same as the rest of the bar.
 */
const FOOTER_ITEMS = [
  { label: "Terms of Use", href: "/terms-of-use" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "How We Use Your Data", href: null },
  {
    label: "Do Not Sell or Share My Personal Information",
    href: "/do-not-sell",
  },
  { label: "Your California Privacy Rights", href: null },
  { label: "Send Feedback", href: null },
] as const;

export default function LinksArtistHero({
  name,
  image,
  imageOptimizable,
  chrome,
  tabFont,
  tabColor,
  showTour,
  showSignup,
  shopHref,
  listenHref,
  watchHref,
}: LinksHeroProps) {
  const [panel, setPanel] = useState<Panel>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [signupState, setSignupState] = useState<
    "idle" | "loading" | "done" | "error"
  >("idle");
  const [signupError, setSignupError] = useState("");

  useEffect(() => {
    if (!panel) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanel(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [panel]);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setSignupState("loading");
    setSignupError("");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, marketingConsent }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Something went wrong");
      setSignupState("done");
      setEmail("");
      setMarketingConsent(false);
    } catch (err) {
      setSignupState("error");
      setSignupError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  function openPanel(next: Exclude<Panel, null>) {
    setMenuOpen(false);
    setPanel(next);
  }

  const font = TAB_FONT_CLASSES[tabFont];
  // The artist's brand colour, when they set one, tints the tab text
  // (desktop nav, Menu button, mobile menu items). An inline style
  // beats the theme's text-white class; unset keeps the theme colours.
  const tabStyle = tabColor ? { color: tabColor } : undefined;
  const visibleTabLabels = [
    ...(shopHref ? ["Shop"] : []),
    ...(showTour ? ["Tour"] : []),
    ...(listenHref ? ["Listen"] : []),
    ...(watchHref ? ["Watch"] : []),
    ...(showSignup ? ["Signup"] : []),
  ];
  const hasTabs = visibleTabLabels.length > 0;

  const navLinkClass = `${font.nav} inline-flex min-h-11 items-center transition hover:opacity-70`;
  const menuItemClass = `${font.menu} flex min-h-12 w-full items-center py-2 text-left transition hover:opacity-70`;

  return (
    <div className="relative h-[100svh] w-full overflow-hidden bg-black text-white">
      {/* The photo IS the page. */}
      <Image
        src={image}
        alt={name}
        fill
        priority
        sizes="100vw"
        className="card-img object-cover object-[50%_25%]"
        unoptimized={!imageOptimizable}
      />
      {/* Neutral legibility scrims, top and bottom — black only, never a
          theme colour wash; the photo itself is never recoloured. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 to-transparent"
      />

      {/* Transparent header: artist name as the wordmark, nav top-right. */}
      <header className="absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-4 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8 sm:pt-6">
        <p className={`display max-w-[62vw] break-words text-[26px] leading-[0.95] sm:max-w-none sm:text-3xl ${chrome.navText}`}>
          {name}
        </p>

        {/* Desktop nav: the visible tabs, always in this order. */}
        {hasTabs ? (
          <nav
            aria-label={`${name} — ${visibleTabLabels.join(", ")}`}
            className="hidden items-start gap-6 md:flex lg:gap-8"
          >
            {shopHref ? (
              <a
                href={shopHref}
                target="_blank"
                rel="noopener noreferrer"
                style={tabStyle}
                className={`${navLinkClass} ${chrome.navText}`}
              >
                Shop
              </a>
            ) : null}
            {showTour ? (
              <button
                type="button"
                onClick={() => openPanel("tour")}
                style={tabStyle}
                className={`${navLinkClass} ${chrome.navText}`}
              >
                Tour
              </button>
            ) : null}
            {listenHref ? (
              <a
                href={listenHref}
                target="_blank"
                rel="noopener noreferrer"
                style={tabStyle}
                className={`${navLinkClass} ${chrome.navText}`}
              >
                Listen
              </a>
            ) : null}
            {watchHref ? (
              <a
                href={watchHref}
                target="_blank"
                rel="noopener noreferrer"
                style={tabStyle}
                className={`${navLinkClass} ${chrome.navText}`}
              >
                Watch
              </a>
            ) : null}
            {showSignup ? (
              <button
                type="button"
                onClick={() => openPanel("signup")}
                style={tabStyle}
                className={`${navLinkClass} ${chrome.navText}`}
              >
                Signup
              </button>
            ) : null}
          </nav>
        ) : null}

        {/* Mobile nav: a Menu that reveals the same visible tabs, same order. */}
        {hasTabs ? (
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="Menu"
            style={tabStyle}
            className={`${font.nav} md:hidden ${chrome.menuButton}`}
          >
            Menu
          </button>
        ) : null}
      </header>

      {menuOpen ? (
        <div
          className={`links-panel-in absolute inset-x-0 top-16 z-30 mx-4 px-5 py-4 shadow-[0_30px_70px_rgba(0,0,0,0.55)] md:hidden ${chrome.menuPanel}`}
          role="menu"
        >
          {shopHref ? (
            <a
              href={shopHref}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              style={tabStyle}
              className={menuItemClass}
            >
              Shop
            </a>
          ) : null}
          {showTour ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => openPanel("tour")}
              style={tabStyle}
              className={menuItemClass}
            >
              Tour
            </button>
          ) : null}
          {listenHref ? (
            <a
              href={listenHref}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              style={tabStyle}
              className={menuItemClass}
            >
              Listen
            </a>
          ) : null}
          {watchHref ? (
            <a
              href={watchHref}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              style={tabStyle}
              className={menuItemClass}
            >
              Watch
            </a>
          ) : null}
          {showSignup ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => openPanel("signup")}
              style={tabStyle}
              className={menuItemClass}
            >
              Signup
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Thin legal footer bar at the very bottom of the hero.
          Sony's footer on vanityband.com, verbatim: copyright on its own
          line, then the legal items (plus Cookie Settings) separated by
          "/" — see .links-footer-links in globals.css. Only the company
          is swapped: Melted Mindz Records for Sony Music Entertainment.
          Legal links only — the social text links were removed here and
          render nowhere on the page. */}
      <footer
        className={`absolute inset-x-0 bottom-0 z-30 px-[13px] pb-[max(13px,env(safe-area-inset-bottom))] pt-[13px] text-center text-[13px] leading-relaxed ${chrome.footerBar}`}
      >
        <p>
          <span>© {new Date().getFullYear()} Melted Mindz Records</span>
          <br />
          <span className="links-footer-links">
            {FOOTER_ITEMS.map((item) =>
              item.href ? (
                <Link
                  key={item.label}
                  href={item.href}
                  className={chrome.footerLink}
                >
                  {item.label}
                </Link>
              ) : (
                <span key={item.label}>{item.label}</span>
              ),
            )}
            {/* Re-opens the cookie preferences modal so a visitor can
                change their choice after deciding (see CookieConsent) —
                the same control as the main-site footer's "Cookie
                settings" button. */}
            <button
              type="button"
              onClick={openCookiePreferences}
              className={chrome.footerLink}
            >
              Cookie Settings
            </button>
          </span>
        </p>
      </footer>

      {/* Slide-in panels (Tour / Signup). */}
      {panel ? (
        <>
          <button
            type="button"
            aria-label="Close panel"
            onClick={() => setPanel(null)}
            className="absolute inset-0 z-40 cursor-default bg-black/40"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={panel === "tour" ? "Tour Dates" : "Signup"}
            className={`links-panel-in absolute inset-y-0 right-0 z-50 flex w-full flex-col overflow-y-auto sm:max-w-md ${chrome.panel}`}
          >
            <div className="flex items-start justify-between gap-4 px-6 pt-6">
              <h2 className={`${font.heading} ${chrome.panelHeading}`}>
                {panel === "tour" ? "Tour Dates" : "Signup"}
              </h2>
              <button
                type="button"
                onClick={() => setPanel(null)}
                aria-label="Close"
                className={`${chrome.panelClose} flex h-11 w-11 shrink-0 items-center justify-center`}
              >
                ✕
              </button>
            </div>

            {panel === "tour" ? (
              <div className={`flex-1 px-6 pb-8 pt-4 ${chrome.panelText}`}>
                {/*
                  There is no tour data source in this repo (no tour or
                  Seated field on the artist record, no tour table), so
                  the panel can only say plainly that there are no
                  upcoming dates. Never invent a date, venue or ticket
                  link. When a tour source is added, real dates list here.
                */}
                <p className="text-[15px] leading-relaxed">No upcoming dates</p>
              </div>
            ) : (
              <div className="flex flex-1 flex-col px-6 pb-8 pt-4">
                <p className={`text-[15px] leading-relaxed ${chrome.panelText}`}>
                  Please sign up for the {name} mailing list and we&rsquo;ll
                  keep you up to date on news, tours, music and much more.
                </p>
                {signupState === "done" ? (
                  <p className={`mt-6 text-[15px] ${chrome.panelText}`} role="status">
                    Thank you for signing up!
                  </p>
                ) : (
                  <form onSubmit={handleSignup} className="mt-6">
                    <label
                      htmlFor="links-signup-email"
                      className={`caps block text-[11px] tracking-[0.2em] ${chrome.panelText}`}
                    >
                      Email address *
                    </label>
                    <input
                      id="links-signup-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email address"
                      className={`mt-2 w-full px-4 py-3 text-[15px] outline-none ${chrome.signupInput}`}
                    />
                    <label
                      className={`mt-4 flex items-start gap-3 text-left text-xs leading-relaxed ${chrome.panelText}`}
                    >
                      <input
                        type="checkbox"
                        checked={marketingConsent}
                        onChange={(e) => setMarketingConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-molten"
                      />
                      <span>
                        Yes, email me news and marketing from Melted Mindz
                        Records about {name}. See our{" "}
                        <Link href="/privacy-policy" className="underline">
                          Privacy Policy
                        </Link>
                        .
                      </span>
                    </label>
                    {signupState === "error" ? (
                      <p className="mt-3 text-sm text-red-600" role="alert">
                        {signupError}
                      </p>
                    ) : null}
                    <button
                      type="submit"
                      disabled={signupState === "loading"}
                      className={`caps mt-6 w-full px-6 py-3.5 text-[13px] disabled:opacity-50 ${chrome.signupButton}`}
                    >
                      {signupState === "loading" ? "Signing up…" : "Sign up"}
                    </button>
                  </form>
                )}
                <p
                  className={`mt-auto pt-10 text-center text-[11px] leading-relaxed ${chrome.panelText}`}
                >
                  <Link href="/privacy-policy" className={chrome.panelFooterLink}>
                    Privacy Policy
                  </Link>
                  {" | "}
                  <Link href="/do-not-sell" className={chrome.panelFooterLink}>
                    Your Privacy Choices
                  </Link>
                  {" | "}
                  <Link href="/do-not-sell" className={chrome.panelFooterLink}>
                    Do Not Sell My Personal Information
                  </Link>
                  <span className="mt-1 block">© 2026 {name}</span>
                </p>
              </div>
            )}
          </aside>
        </>
      ) : null}
    </div>
  );
}

