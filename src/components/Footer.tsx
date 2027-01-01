"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Emblem from "@/components/Emblem";
import { labelSocials } from "@/lib/site";
import type { SiteChrome } from "@/lib/settingsSchema";
/**
 * Inner-page footer: black, centred emblem 120px, slogan 17px,
 * slash ornaments, Instagram + 82x32 button, copyright 11px on
 * two centred lines. Home has no footer (fixed 100vh screen).
 */
export default function Footer({ chrome }: { chrome?: SiteChrome }) {
  const socials = chrome?.socials ?? labelSocials;
  const footerText = chrome?.footerText ?? "Melted Mindz Records. Birmingham, Alabama.";
  const pathname = usePathname();
  if (pathname === "/" || pathname?.startsWith("/admin")) return null;
  const instagram =
    socials.find((s) => /instagram/i.test(s.label)) ??
    labelSocials.find((s) => /instagram/i.test(s.label));
  const parts = footerText.split(/\.\s+/).map((p) => p.replace(/\.$/, "")).filter(Boolean);
  const line1 = parts[0] ? `${parts[0]}.` : "Melted Mindz Records.";
  const line2 = parts.slice(1).join(". ") ? `${parts.slice(1).join(". ")}.` : "Birmingham, Alabama.";
  return (
    <footer className="site-footer">
      <div aria-hidden="true" className="footer-slashes mono">
        <span>{"///////"}</span>
        <span>{"\\\\\\\\\\\\"}</span>
      </div>
      <Emblem className="footer-emblem" />
      <p className="footer-slogan grotesk">Innovate. Inspire. Amplify.</p>
      <div className="footer-actions">
        {instagram && (
          <a href={instagram.href} target="_blank" rel="noopener noreferrer" className="footer-instagram grotesk">
            Instagram
          </a>
        )}
        <Link href="/contact" className="footer-button grotesk">
          Melt in
        </Link>
      </div>
      <p className="footer-copyright grotesk">
        <span>© {new Date().getFullYear()} {line1}</span>
        <span>{line2}</span>
      </p>
    </footer>
  );
}
