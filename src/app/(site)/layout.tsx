import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RevealObserver from "@/components/RevealObserver";
import { getSettings } from "@/lib/settings";
import { chromeFrom } from "@/lib/settingsSchema";

// Public-site chrome: menu bar, footer, cookie banner script, scroll-reveal
// and grain. Only pages inside the (site) route group get this layout — the
// admin portal (and API routes) render under the minimal root layout, so the
// public menu, logo, footer and cookie pop-up never appear on the admin,
// whatever hostname serves it.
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
      <Navbar chrome={chrome} />

      <main className="flex-1">{children}</main>

      <Footer chrome={chrome} />

      <RevealObserver />
      <div className="grain" aria-hidden="true" />
    </>
  );
}
