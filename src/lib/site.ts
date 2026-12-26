/* Label-wide links and facts used across the site. */

export const labelSocials = [
  { label: "Instagram", href: "https://www.instagram.com/meltedmindzrecords" },
  { label: "TikTok", href: "https://www.tiktok.com/@meltedmindzrecords" },
  { label: "YouTube", href: "https://www.youtube.com/@meltedmindzrecords" },
  { label: "X", href: "https://x.com/mindzlabel" },
] as const;

export const GET_SIGNED_URL = "https://meltedmindzrecords.zite.so";
export const ARTIST_TOOLS_URL = "https://artisttools.meltedmindzrecords.com";
export const SHOP_URL = "https://shop.meltedmindzrecords.com";
/**
 * The public website. The admin portal lives on admin.meltedmindzrecords.com,
 * so any admin link that should open the public site must be absolute
 * against this — a relative path would resolve on the admin subdomain.
 */
export const PUBLIC_SITE_URL = "https://www.meltedmindzrecords.com";
export const CONTACT_EMAIL = "info@meltedmindzrecords.com";
