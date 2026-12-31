"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { GET_SIGNED_URL, labelSocials } from "@/lib/site";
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
 * (hidden ≤480px), menu toggle and Get signed CTA right. The bar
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
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar({ chrome }: { chrome?: SiteChrome }) {
  const socials = chrome?.socials ?? labelSocials;
  const demoUrl = chrome?.demoUrl ?? GET_SIGNED_URL;
  const pathname = usePathname();
  // Menu state is keyed to the route it was opened on, so SPA
  // navigation closes it without an effect.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;
  const [barVisible, setBarVisible] = useState(true);
  const lastY = useRef(0);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Hide-on-scroll-down / show-on-scroll-up for the mobile bar.
  // Always visible near the top; the open menu forces it visible
  // at render time below, so scrolling with the menu open never
  // strands the panel off-screen.
  useEffect(() => {
    lastY.current = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        const delta = y - lastY.current;
        if (y <= 21) {
          setBarVisible(true);
        } else if (delta > 4) {
          setBarVisible(false);
        } else if (delta < -4) {
          setBarVisible(true);
        }
        lastY.current = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Escape closes the menu and returns focus to the toggle.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuPath(null);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // The website editor (/admin) has its own header.
  if (pathname.startsWith("/admin")) return null;

  const isHome = pathname === "/";
  const instagram =
    socials.find((s) => /instagram/i.test(s.label)) ??
    labelSocials.find((s) => /instagram/i.test(s.label));

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  const shown = barVisible || menuOpen;

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-50 text-white">
      {/* Desktop masthead (hidden ≤1024px by .rebellion-masthead). */}
      <div className="rebellion-masthead px-5 pt-4 lg:grid lg:grid-cols-12 lg:items-start lg:pt-7">
        {/* Logo lockup, top-left (~130px): small mark + wordmark text. */}
        <div className="flex items-start justify-between gap-4 lg:col-span-2 lg:block">
          <Link
            href="/"
            aria-label="Melted Mindz Records home"
            className="rebellion-focus pointer-events-auto flex min-h-11 shrink-0 items-center gap-2.5"
          >
            <Image
              src="/logo/Melted.Mindz.Records-Logo.jpg"
              alt=""
              width={150}
              height={150}
              priority
              className="h-9 w-9 rounded-full object-cover lg:h-10 lg:w-10"
            />
            <span className="grotesk text-[15px] leading-[17px] mix-blend-difference">
              Melted Mindz
              <br />
              Records
            </span>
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
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rebellion-focus mono inline-flex min-h-11 items-center border border-white px-4 text-[11px] uppercase tracking-[0.16em] transition-colors hover:bg-white hover:text-black"
            >
              Get signed
            </a>
          </div>
        </div>

        {/* Two-line tagline at ~18% (col 3). */}
        <p
          aria-hidden="true"
          className="grotesk pointer-events-auto col-start-3 col-span-2 hidden text-[16px] leading-[20px] mix-blend-difference lg:block"
        >
          Innovate. Inspire.
          <br />
          Amplify.
        </p>

        {/* Vertical stacked mini-nav at ~33% (col 5), inner pages only.
            15px on a 20px line; active = leading bullet + underline. */}
        {!isHome && (
          <nav aria-label="Primary" className="pointer-events-auto col-start-5 col-span-2 hidden mix-blend-difference lg:block">
            <ul>
              {primary.map((l) => {
                const active = isActive(l.href);
                return (
                  <li key={l.href} className="h-5">
                    <Link
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      className={`rebellion-focus grotesk relative inline-flex h-5 items-center text-[15px] leading-[20px] underline-offset-4 hover:underline ${
                        active ? "underline" : ""
                      }`}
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
        <div className="pointer-events-auto col-start-8 col-span-5 hidden items-start justify-end gap-10 mix-blend-difference lg:flex">
          {instagram && (
            <a
              href={instagram.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rebellion-focus grotesk inline-flex h-5 items-center text-[15px] leading-[20px] underline-offset-4 hover:underline"
            >
              Instagram
            </a>
          )}
          <a
            href={demoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rebellion-focus mono -mt-2.5 inline-flex min-h-11 items-center border border-white px-5 text-[11px] uppercase tracking-[0.18em] transition-colors hover:bg-white hover:text-black"
          >
            Get signed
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
        className={`rebellion-mobile-chrome pointer-events-auto ${shown ? "" : "rebellion-mobile-chrome--hidden"}`}
      >
        <div className="rebellion-mobile-bar">
          <Link
            href="/"
            aria-label="Melted Mindz Records home"
            onClick={() => setMenuPath(null)}
            className="rebellion-focus rebellion-mobile-brand"
          >
            <Image
              src="/logo/Melted.Mindz.Records-Logo.jpg"
              alt=""
              width={150}
              height={150}
              priority
              className="h-[34px] w-[34px] shrink-0 rounded-full object-cover"
            />
            <span className="grotesk text-[13px] leading-[15px]">
              Melted Mindz
              <br />
              Records
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {instagram && (
              <a
                href={instagram.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rebellion-focus rebellion-bar-instagram mono inline-flex min-h-11 items-center px-2 text-[12.5px] uppercase tracking-[0.14em] underline-offset-4 hover:underline"
              >
                Instagram
              </a>
            )}
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="rebellion-mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuPath(menuOpen ? null : pathname)}
              className="rebellion-focus mono inline-flex min-h-11 min-w-11 items-center justify-center px-3 text-[12.5px] uppercase tracking-[0.14em] underline-offset-4 hover:underline"
            >
              {menuOpen ? "Close" : "Menu"}
            </button>
            <a
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rebellion-focus mono inline-flex min-h-11 items-center border border-[#fefefe] px-3.5 text-[12.5px] uppercase tracking-[0.14em] transition-colors hover:bg-[#fefefe] hover:text-[#161616]"
            >
              Get signed
            </a>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="rebellion-mobile-menu"
            aria-label="Primary"
            className="rebellion-mobile-panel"
          >
            <ul>
              {primary.map((l, i) => {
                const active = isActive(l.href);
                return (
                  <li
                    key={l.href}
                    className="rebellion-mobile-panel-item"
                    style={{ "--i": i } as React.CSSProperties}
                  >
                    <Link
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMenuPath(null)}
                      className={`rebellion-focus grotesk relative flex min-h-12 w-full items-center text-left text-[14.6px] uppercase tracking-[0.04em] underline-offset-4 ${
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
              {instagram && (
                <li
                  className="rebellion-mobile-panel-item"
                  style={{ "--i": primary.length } as React.CSSProperties}
                >
                  <a
                    href={instagram.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMenuPath(null)}
                    className="rebellion-focus grotesk flex min-h-12 w-full items-center text-left text-[14.6px] uppercase tracking-[0.04em] underline-offset-4 hover:underline"
                  >
                    Instagram
                  </a>
                </li>
              )}
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
