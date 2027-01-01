import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter_Tight, Roboto_Flex, Rubik_Wet_Paint } from "next/font/google";
import "./globals.css";

import { getSettings } from "@/lib/settings";

// Atlantic-style display face: a variable grotesk, set tall and condensed.
const display = Roboto_Flex({
  variable: "--font-display-face",
  subsets: ["latin"],
  axes: ["wdth", "YTUC", "opsz"],
});

// Mono metadata face: catalogue codes, dates, genres, section numbers.
const mono = IBM_Plex_Mono({
  variable: "--font-mono-face",
  subsets: ["latin"],
  weight: ["400", "500"],
});

// Liquid/distorted display face for inner-page headings (free, Google Fonts).
const liquid = Rubik_Wet_Paint({
  variable: "--font-liquid-face",
  subsets: ["latin"],
  weight: "400",
});

const body = Inter_Tight({
  variable: "--font-body",
  subsets: ["latin"],
});

// Title, description and share image are edited at /admin/settings.
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL("https://www.meltedmindzrecords.com"),
    title: {
      default: s.seo_title,
      template: "%s | Melted Mindz Records",
    },
    description: s.seo_description,
    ...(s.seo_image
      ? {
          openGraph: { title: s.seo_title, description: s.seo_description, images: [s.seo_image] },
          twitter: { card: "summary_large_image", images: [s.seo_image] },
        }
      : {}),
  };
}

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable} ${liquid.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Lets CSS hide scroll-reveal content only when JS will reveal it. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>

      <body className="relative flex min-h-screen flex-col bg-black text-white">{children}</body>
    </html>
  );
}
