"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { labelSocials } from "@/lib/site";
import type { SiteChrome } from "@/lib/settingsSchema";
/**
 * Poster footer matching Rebellion: full-height paper poster,
 * slash ornaments, circled-① slogan stacked at ~18%, scattered ×
 * marks, heat disc centre, spelled-out Instagram + outlined CTA
 * (to Contact) at the bottom, tiny mono copyright bottom-left.
 * No newsletter block (the fixed subscribe slot is the funnel),
 * no nav columns, no legal row — Rebellion has none of those.
 * Phone inverts to the black poster (globals.css).
 */
export default function Footer({ chrome }: { chrome?: SiteChrome }) {
  const socials = chrome?.socials ?? labelSocials;
  const footerText = chrome?.footerText ?? "Melted Mindz Records. Birmingham, Alabama.";
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  const instagram =
    socials.find((s) => /instagram/i.test(s.label)) ??
    labelSocials.find((s) => /instagram/i.test(s.label));
  return (
    <footer className="paper rebellion-footer relative overflow-hidden text-[var(--ink)]">
      <div className="rebellion-footer-inner relative flex min-h-[100svh] flex-col px-5 pb-6 pt-7 sm:px-10">
        <div aria-hidden="true" className="rebellion-footer-slashes mono flex select-none items-start justify-between text-[13px] tracking-[0.35em] text-[rgba(22,22,22,0.45)]">
          <span>{"///////"}</span>
          <span className="hidden sm:inline">{"\\\\\\"}</span>
        </div>
        <span aria-hidden="true" className="mono absolute right-[12%] top-[18%] hidden select-none text-[rgba(22,22,22,0.4)] sm:block">×</span>
        <span aria-hidden="true" className="mono absolute left-[46%] top-[64%] hidden select-none text-[rgba(22,22,22,0.4)] lg:block">×</span>
        <span aria-hidden="true" className="mono absolute right-[30%] top-[38%] hidden select-none text-[var(--molten)] lg:block">×</span>
        <span aria-hidden="true" className="mono absolute bottom-[26%] left-[6%] hidden select-none text-[rgba(22,22,22,0.4)] sm:block">×</span>
        <div className="rebellion-footer-main relative z-10 lg:grid lg:flex-1 lg:grid-cols-12 lg:items-start">
          <div className="rebellion-footer-slogan lg:col-start-3 lg:col-span-4 lg:pt-[9vh]">
            <p className="mono text-[13px] tracking-[0.1em]">①</p>
            <h2 className="rebellion-footer-headline grotesk mt-4 text-[40px] leading-[1.08]">
              <span className="block">Innovate.</span>
              <span className="block">Inspire.</span>
              <span className="block">Amplify.</span>
            </h2>
          </div>
        </div>
        <div aria-hidden="true" className="rebellion-heat-disc rebellion-footer-disc pointer-events-none relative mx-auto my-12 h-44 w-44 shrink-0 rounded-full sm:h-56 sm:w-56 lg:absolute lg:left-1/2 lg:top-[44%] lg:my-0 lg:h-[300px] lg:w-[300px] lg:-translate-x-1/2 lg:-translate-y-1/2 xl:h-[340px] xl:w-[340px]" />
        <div className="rebellion-footer-lean relative z-10 mt-16 flex flex-wrap items-center gap-x-8 gap-y-2 lg:mt-0">
          <div className="rebellion-footer-cluster ml-auto flex items-center gap-7">
            {instagram && (
              <a href={instagram.href} target="_blank" rel="noopener noreferrer" className="rebellion-footer-instagram rebellion-focus grotesk inline-flex min-h-11 items-center text-[15px] underline-offset-4 hover:underline">
                Instagram
              </a>
            )}
            <Link href="/contact" className="rebellion-focus mono inline-flex min-h-11 items-center border border-[rgba(22,22,22,0.8)] px-5 text-[11px] uppercase tracking-[0.18em] transition-colors hover:bg-[var(--ink)] hover:text-[var(--paper)]">
              Melt in
            </Link>
          </div>
        </div>
        <p className="rebellion-footer-copyright mono relative z-10 mt-2 inline-flex min-h-11 items-center text-[10px] uppercase tracking-[0.12em] text-[var(--mono-grey)]">
          © {new Date().getFullYear()} {footerText}
        </p>
      </div>
    </footer>
  );
}
