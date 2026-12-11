import { Great_Vibes, Playfair_Display } from "next/font/google";

import CookieConsent from "@/components/CookieConsent";

/**
 * Links layout: the /links pages live outside the (site) route group, so
 * they get none of its chrome (no Navbar, no Footer, no grain). They get
 * only what a Vanity-style mini-site needs:
 *
 * - Two fonts for the artist's tab branding, loaded here — NOT in the
 *   root layout — so the main site's typography is untouched:
 *   Great Vibes, the flowing italic script the tabs use by default,
 *   and Playfair Display, the classic serif an artist can pick instead.
 *   (The other two tab fonts — the site's clean sans and bold display —
 *   come from the root layout's variables, which wrap every route.)
 *   Both are exposed as CSS variables; globals.css maps them to the
 *   `font-script` and `font-serif` utilities.
 * - The site's own cookie consent (banner + preferences modal), with the
 *   links-page copy variant. The component is mounted only in the (site)
 *   layout otherwise, so without this the banner never appears on /links.
 */
const script = Great_Vibes({
  variable: "--font-script-face",
  subsets: ["latin"],
  weight: "400",
});

const serif = Playfair_Display({
  variable: "--font-serif-face",
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
});

export default function LinksLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={`${script.variable} ${serif.variable}`}>
      {children}
      <CookieConsent copy="links" />
    </div>
  );
}
