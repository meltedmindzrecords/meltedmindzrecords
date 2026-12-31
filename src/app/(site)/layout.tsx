import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RevealObserver from "@/components/RevealObserver";
import SectionIndicator from "@/components/SectionIndicator";
import SubscribeSlot from "@/components/SubscribeSlot";
import CookieConsent from "@/components/CookieConsent";
import { ArtistsViewProvider } from "@/components/ArtistsViewContext";
import { getSettings } from "@/lib/settings";
import { chromeFrom } from "@/lib/settingsSchema";

// Public-site chrome: menu bar, footer, the site's own cookie consent
// (banner + preferences), scroll-reveal and grain. Only pages inside the
// (site) route group get this layout — the admin portal (and API routes)
// render under the minimal root layout, so the public menu, logo, footer
// and cookie banner never appear on the admin, whatever hostname serves it.
//
// CookieYes is gone: Theodore removed it on the CookieYes side, and this
// layout no longer loads its script — the custom consent system in
// lib/cookie-consent.ts + components/CookieConsent.tsx is the site's only
// consent banner. Do not add a third-party consent script back here.
//
// The artists roster header (Navbar) and the artists page share the roster
// view state — the "Artists" / "Legacy Artists" tabs in the header switch
// the grid in place, and the header's "Select an Artist" dropdown lists
// the roster — so both are wrapped in ArtistsViewProvider.
export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const chrome = chromeFrom(await getSettings());
  return (
    <>
      <a
        href="#main-content"
        className="caps sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-white focus:px-5 focus:py-3 focus:text-[12px] focus:text-black"
      >
        Skip to content
      </a>
      <ArtistsViewProvider>
        <Navbar chrome={chrome} />

        <main id="main-content" className="flex-1">{children}</main>
      </ArtistsViewProvider>

      <Footer chrome={chrome} />

      <CookieConsent />

      <SectionIndicator />
      <SubscribeSlot />

      <RevealObserver />
      <div className="grain" aria-hidden="true" />
    </>
  );
}
