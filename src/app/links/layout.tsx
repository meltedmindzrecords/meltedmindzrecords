import { Great_Vibes } from "next/font/google";

import CookieConsent from "@/components/CookieConsent";

/**
 * Links layout: the /links pages live outside the (site) route group, so
 * they get none of its chrome (no Navbar, no Footer, no grain). They get
 * only what a Vanity-style mini-site needs:
 *
 * - One flowing italic script font for the nav items and panel headings.
 *   It is loaded here — NOT in the root layout — so the main site's
 *   typography is untouched. The font is exposed as the --font-script-face
 *   variable; globals.css maps it to the `font-script` utility.
 * - The site's own cookie consent (banner + preferences modal), with the
 *   links-page copy variant. The component is mounted only in the (site)
 *   layout otherwise, so without this the banner never appears on /links.
 */
const script = Great_Vibes({
  variable: "--font-script-face",
  subsets: ["latin"],
  weight: "400",
});

export default function LinksLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={script.variable}>
      {children}
      <CookieConsent copy="links" />
    </div>
  );
}
