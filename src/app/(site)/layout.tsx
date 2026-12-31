import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RevealObserver from "@/components/RevealObserver";
import SectionIndicator from "@/components/SectionIndicator";
import SubscribeSlot from "@/components/SubscribeSlot";
import { getSettings } from "@/lib/settings";
import { chromeFrom } from "@/lib/settingsSchema";

// Public-site chrome: menu bar, footer, scroll-reveal and grain.
// No cookie banner and no legal pages: Rebellion has neither
// (Theodore, Dec 31 2026 — exact match). Compliance risk flagged
// in the PR that removed them.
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
      <Navbar chrome={chrome} />

      <main id="main-content" className="flex-1">{children}</main>

      <Footer chrome={chrome} />


      <SectionIndicator />
      <SubscribeSlot />

      <RevealObserver />
      <div className="grain" aria-hidden="true" />
    </>
  );
}
