import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Verbatim Rebellion page match (Dec 31, 2026): public site is
  // exactly ① Home / ② Artists (panel only) / ③ About / ④ Contact +
  // external Social. Every other former public URL permanently
  // redirects to its nearest verbatim page. Data is untouched.
  async redirects() {
    return [
      { source: "/news", destination: "/", permanent: true },
      { source: "/releases", destination: "/", permanent: true },
      { source: "/releases/:slug", destination: "/", permanent: true },
      { source: "/artists/:slug", destination: "/artists", permanent: true },
      { source: "/links", destination: "/artists", permanent: true },
      { source: "/links/:artist", destination: "/artists", permanent: true },
      { source: "/careers", destination: "/about", permanent: true },
      { source: "/internships", destination: "/about", permanent: true },
      { source: "/internships/apply", destination: "/about", permanent: true },
      { source: "/apply", destination: "/about", permanent: true },
      // Legal/copyright pages removed Dec 31, 2026 (Rebellion has
      // none; Theodore exact-match instruction). Old URLs land home.
      { source: "/privacy-policy", destination: "/", permanent: true },
      { source: "/terms-of-use", destination: "/", permanent: true },
      { source: "/cookie-policy", destination: "/", permanent: true },
      { source: "/dmca", destination: "/", permanent: true },
      { source: "/accessibility", destination: "/", permanent: true },
      { source: "/do-not-sell", destination: "/", permanent: true },
    ];
  },
  images: {
    // Photos uploaded to Supabase Storage (used by the content tables).
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      {
        protocol: "https",
        hostname: "shop.meltedmindzrecords.com",
      },
      {
        protocol: "https",
        hostname: "files.cdn.printful.com",
      },
    ],
  },
};

export default nextConfig;
