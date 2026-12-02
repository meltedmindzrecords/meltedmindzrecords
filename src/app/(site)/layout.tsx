import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RevealObserver from "@/components/RevealObserver";
import { ArtistsViewProvider } from "@/components/ArtistsViewContext";
import { getSettings } from "@/lib/settings";
import { chromeFrom } from "@/lib/settingsSchema";

// Public-site chrome: menu bar, footer, cookie banner script, scroll-reveal
// and grain. Only pages inside the (site) route group get this layout — the
// admin portal (and API routes) render under the minimal root layout, so the
// public menu, logo, footer and cookie pop-up never appear on the admin,
// whatever hostname serves it.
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
      <script
        id="cookieyes"
        type="text/javascript"
        src="https://cdn-cookieyes.com/client_data/3dac0f597e71b5f38db3e5b32dac4dee/script.js"
      />
      <ArtistsViewProvider>
        <Navbar chrome={chrome} />

        <main className="flex-1">{children}</main>
      </ArtistsViewProvider>

      <Footer chrome={chrome} />

      <RevealObserver />
      <div className="grain" aria-hidden="true" />
    </>
  );
}
