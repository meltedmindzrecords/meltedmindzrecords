"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import Emblem from "@/components/Emblem";
import { labelSocials } from "@/lib/site";
import type { SiteChrome } from "@/lib/settingsSchema";

/**
 * Rebellion-system header.
 *
 * Desktop (>1024px), unchanged: a non-sticky poster masthead that
 * scrolls away with the page — logo / two-line tagline / stacked
 * vertical mini-nav / spelled-out Instagram + outlined CTA in the
 * 12-column grid; on the home page the primary nav lives in the
 * hero, so the header stays minimal. Text is white with
 * mix-blend-difference so the same masthead reads on paper and
 * black pages without per-route theming.
 *
 * Mobile (≤1024px): a fixed bar inset by the 21px gutter
 * (top 21px, width calc(100% - 42px)) — logo lockup left, Instagram
 * (hidden ≤480px), menu toggle and Melt in CTA right. The bar
 * hides on scroll down and slides back in 0.22s on scroll up; it is
 * always shown at the top of the page and while the menu is open.
 * The menu panel drops under the bar at the full inner width
 * (paper panel against the black bar) with the primary links plus
 * Instagram stacked full-width, uppercase, wiping/rising in over
 * ~1.1s. It closes on navigate and on Escape.
 */

const primary = [
  { href: "/", label: "Home" },
  { href: "/artists", label: "Artists" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
];
// Mobile menu panel, exact per Theodore's Rebellion screenshot:
// ARTISTS / ABOUT US / SOCIAL / CONTACT US only — no Home, no
// separate Instagram row (Social is the Instagram link).
const mobilePrimary = [
  { href: "/artists", label: "Artists", external: false },
  { href: "/about", label: "About Us", external: false },
  { href: "https://www.instagram.com/meltedmindzhq", label: "Social", external: true },
  { href: "/contact", label: "Contact Us", external: false },
];

export default function Navbar({ chrome }: { chrome?: SiteChrome }) {
  const socials = chrome?.socials ?? labelSocials;
  const pathname = usePathname();
  // Menu state is keyed to the route it was opened on, so SPA
  // navigation closes it without an effect.
  // Home: menu panel visible by default, permanent, no toggle.
  // Inner pages: collapsed by default behind a Menu text toggle.
  const [menuState, setMenuState] = useState<{ path: string; open: boolean } | null>(null);
  const menuOpen = menuState?.path === pathname ? menuState.open : pathname === "/";
  const setMenuOpen = useCallback((open: boolean) => setMenuState({ path: pathname, open }), [pathname]);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Escape closes the menu and returns focus to the toggle.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pathname !== "/") setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen, pathname, setMenuOpen]);

  // The website editor (/admin) has its own header.
  if (pathname.startsWith("/admin")) return null;

  const isHome = pathname === "/";
  const instagram =
    socials.find((s) => /instagram/i.test(s.label)) ??
    labelSocials.find((s) => /instagram/i.test(s.label));

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  const shown = true; // bar + menu panel present on load, per screenshot

  return (
    <header data-page={pathname} className="site-header pointer-events-none absolute inset-x-0 top-0 z-50">
      {/* Desktop masthead (hidden ≤1024px by .rebellion-masthead). */}
      <div className="rebellion-masthead px-5 pt-4 lg:grid lg:grid-cols-12 lg:items-start lg:pt-7">
        {/* Logo lockup, top-left (~130px): small mark + wordmark text. */}
        <div className="flex items-start justify-between gap-4 lg:col-span-2 lg:block">
          <Link
            href="/"
            aria-label="Melted Mindz Records home"
            className="rebellion-focus site-logo pointer-events-auto"
          >
            <Emblem className="site-logo-emblem" />
            <span className="grotesk site-logo-text">Melted Mindz</span>
          </Link>

          {/* Right cluster inside the masthead row. Only reachable
              between the mobile breakpoint and lg in the old layout;
              the fixed mobile bar below owns ≤1024px now. */}
          <div className="pointer-events-auto flex items-center gap-4 mix-blend-difference lg:hidden">
            {isHome && instagram && (
              <a
                href={instagram.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rebellion-focus mono inline-flex min-h-11 items-center text-[11px] uppercase tracking-[0.16em] underline-offset-4 hover:underline"
              >
                Instagram
              </a>
            )}
            <a
              href="/contact"
              className="rebellion-focus mono inline-flex min-h-11 items-center border border-white px-4 text-[11px] uppercase tracking-[0.16em] transition-colors hover:bg-white hover:text-black"
            >
              Melt in
            </a>
          </div>
        </div>

        {/* Two-line tagline at ~18% (col 3). */}
        <p
          aria-hidden="true"
          className="grotesk site-tagline pointer-events-auto hidden lg:block"
        >
          Innovate. Inspire.
          <br />
          Amplify.
        </p>

        {/* Vertical stacked mini-nav at ~33% (col 5), inner pages only.
            15px on a 20px line; active = leading bullet + underline. */}
        {!isHome && (
          <nav aria-label="Primary" className="site-mininav pointer-events-auto hidden lg:block">
            <ul>
              {primary.map((l) => {
                const active = isActive(l.href);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      className={`rebellion-focus grotesk site-mininav-link ${active ? "is-active" : ""}`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute -left-4 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-white"
                        />
                      )}
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        {/* Right cluster: spelled-out Instagram + outlined CTA, no fill. */}
        <div className="site-header-right pointer-events-auto hidden lg:flex">
          {instagram && (
            <a
              href={instagram.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rebellion-focus grotesk site-header-instagram"
            >
              Instagram
            </a>
          )}
          <a
            href="/contact"
            className="rebellion-focus grotesk site-header-button"
          >
            Melt in
          </a>
        </div>
      </div>

      {/* Mobile fixed bar + menu panel (≤1024px only; geometry and
          motion in globals.css under .rebellion-mobile-*). The bar
          is solid near-black with a hairline so it re-themes against
          paper, black and hero states alike; the panel inverts to
          paper. Tap targets stay ≥44px, so the rendered bar is
          52px tall (44 + 4px padding) rather than the spec's 42px
          minimum — see the deviation note in globals.css. */}
      <div
        className={`rebellion-mobile-chrome pointer-events-auto ${shown ? "" : "rebellion-mobile-chrome--hidden"}`} data-page={pathname}
      >
        <div className="rebellion-mobile-bar">
          <Link
            href="/"
            aria-label="Melted Mindz Records home"
            className="rebellion-focus rebellion-mobile-brand"
          >
<Emblem className="rebellion-mobile-emblem" core="#161616" />
          </Link>

          <div className="flex items-center gap-3">
            {!isHome && (
              <button type="button" ref={toggleRef} aria-expanded={menuOpen} aria-controls="rebellion-mobile-menu"
                onClick={() => setMenuOpen(!menuOpen)}
                className="rebellion-focus grotesk min-h-11 text-[15px] underline underline-offset-4">
                {menuOpen ? "·Close" : "Menu"}
              </button>
            )}
            <a
              href="/contact"
              className="rebellion-focus rebellion-mobile-cta grotesk inline-flex min-h-11 items-center border border-[#fefefe] px-4 text-[17px] uppercase tracking-[0.02em] transition-colors hover:bg-[#fefefe] hover:text-[#161616]"
            >
              Melt in
            </a>
          </div>
        </div>

        {/* Menu panel is present on load (Theodore screenshot) —
            not opened by clicking the logo; logo is the home link. */}
        {menuOpen && (
          <nav
            id="rebellion-mobile-menu"
            aria-label="Primary"
            className={`rebellion-mobile-panel ${isHome ? "" : "rebellion-mobile-panel--inner"}`}
          >
            <ul>
              {mobilePrimary.map((l, i) => {
                const active = isActive(l.href);
                return (
                  <li
                    key={l.href}
                    className="rebellion-mobile-panel-item"
                    style={{ "--i": i } as React.CSSProperties}
                  >
                    <Link
                      href={l.href}
                      {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      aria-current={active ? "page" : undefined}
                      onClick={() => { if (pathname !== "/") setMenuOpen(false); }}
                      className={`rebellion-focus rebellion-mobile-panel-link grotesk relative flex min-h-12 w-full items-center text-left uppercase tracking-[0.01em] underline-offset-4 ${
                        active ? "pl-4 underline" : ""
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-current"
                        />
                      )}
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
