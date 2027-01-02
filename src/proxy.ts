import { NextResponse, type NextRequest } from "next/server";

/**
 * Admin-subdomain routing (Next.js 16 "proxy", formerly middleware).
 *
 * The admin portal lives on admin.meltedmindzrecords.com, with the
 * /admin prefix dropped: / is the dashboard, /releases is the
 * releases section, and so on. Requests rewrite internally to the
 * /admin/* routes (the URL the visitor sees stays root-level).
 * meltedmindzrecords.com/admin* redirects to the admin subdomain,
 * so the admin lives only under the subdomain. The admin host never
 * serves public pages — any other page path redirects to the main
 * site. Static assets, API routes and metadata files pass through
 * untouched on both hosts.
 *
 * The artist link-in-bio pages live on links.meltedmindzrecords.com
 * the same way: /<artist-slug> is the artist's link page, / is the
 * roster of link pages. Requests rewrite internally to the /links/*
 * routes (the URL the visitor sees stays root-level). The /links/*
 * routes also work directly on any host, so the pages stay testable
 * before the subdomain is live.
 *
 * Localhost and preview deployments are unaffected: the old /admin
 * paths keep working there, so the portal stays testable before it
 * is live.
 */

const MAIN_HOST = "meltedmindzrecords.com";
const WWW_HOST = "www.meltedmindzrecords.com";
const ADMIN_HOST = "admin.meltedmindzrecords.com";
const LINKS_HOST = "links.meltedmindzrecords.com";

/**
 * Admin sections under /admin (src/app/admin/). The dashboard is
 * the root path; every other section is a first path segment.
 */
const ADMIN_SECTIONS = new Set([
  "activity",
  "artists",
  "careers",
  "homepage",
  "internships",
  "media",
  "news",
  "newsletter",
  "releases",
  "settings",
  "team",
]);

/**
 * The request's hostname, from the Host header (port stripped).
 * The Host header is the source of truth for subdomain routing —
 * Vercel's own multi-tenant pattern reads it the same way — because
 * `request.nextUrl.hostname` does not carry it: locally `next start`
 * reports its bind hostname ("localhost") no matter what Host the
 * client sent, so a Host-header check is the only routing that works
 * both locally (curl --resolve) and on Vercel. `x-forwarded-host`
 * is the fallback for proxies that rewrite Host; nextUrl.hostname
 * is the last resort.
 */
function requestHostname(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-host");
  const host = request.headers.get("host") ?? forwarded ?? "";
  const bare = host.split(":")[0]?.trim().toLowerCase() ?? "";
  return bare !== "" ? bare : request.nextUrl.hostname.toLowerCase();
}

/**
 * An absolute URL on the detected hostname, for same-host redirects
 * (the /admin/* canonicalization on the admin host). The port comes
 * from the request URL — present locally (e.g. :3000), empty on
 * Vercel — so local --resolve testing stays on the subdomain
 * instead of dropping to the server's bind hostname.
 */
function sameHostUrl(request: NextRequest, path: string): URL {
  const port = request.nextUrl.port;
  return new URL(
    `${request.nextUrl.protocol}//${requestHostname(request)}${port ? `:${port}` : ""}${path}`,
  );
}

function isMetadataPath(pathname: string): boolean {
  return (
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml"
  );
}

function isAdminSectionPath(pathname: string): boolean {
  if (pathname === "/") return true;
  const first = pathname.slice(1).split("/")[0];
  return ADMIN_SECTIONS.has(first ?? "");
}

function handleAdminHost(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const search = request.nextUrl.search;

  // Old /admin URLs on the admin host canonicalize to the root-level
  // path: /admin → /, /admin/releases → /releases. (The admin UI
  // links /admin/* paths; this is for bookmarks and the login page's
  // default `next`.)
  if (pathname === "/admin") {
    return NextResponse.redirect(sameHostUrl(request, `/${search}`), 308);
  }
  if (pathname.startsWith("/admin/")) {
    return NextResponse.redirect(
      sameHostUrl(request, `${pathname.slice("/admin".length) || "/"}${search}`),
      308,
    );
  }

  // Static assets, image optimization, API routes and metadata
  // files pass through untouched. (The admin calls /api/revalidate
  // from this host.)
  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/_vercel/") ||
    pathname.startsWith("/api/") ||
    isMetadataPath(pathname)
  ) {
    return NextResponse.next();
  }

  // Admin pages live at the root of this host. Any other page path
  // is a public path — the admin host never serves public pages, so
  // it redirects to the main site.
  if (!isAdminSectionPath(pathname)) {
    return NextResponse.redirect(
      new URL(`https://${MAIN_HOST}${pathname}${search}`),
      308,
    );
  }

  // Rewrite to the real /admin/* route; the visitor's URL stays
  // root-level. RSC rewrite headers propagate automatically.
  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/admin" : `/admin${pathname}`;
  return NextResponse.rewrite(url);
}

/**
 * Link-in-bio host (links.meltedmindzrecords.com): one page per artist
 * at the root level — /b1ak3 is the artist's link page, / is the
 * roster of link pages. Requests rewrite internally to the /links/*
 * routes (the URL the visitor sees stays root-level). The /links/*
 * routes also work directly on any host (localhost, preview, main
 * site), so the pages stay testable before the subdomain is live.
 */
function handleLinksHost(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const search = request.nextUrl.search;

  // Old /links URLs on the links host canonicalize to the root-level
  // path: /links → /, /links/b1ak3 → /b1ak3. (The links pages link
  // /links/* paths; this is for bookmarks and pasted URLs.)
  if (pathname === "/links") {
    return NextResponse.redirect(sameHostUrl(request, `/${search}`), 308);
  }
  if (pathname.startsWith("/links/")) {
    return NextResponse.redirect(
      sameHostUrl(request, `${pathname.slice("/links".length) || "/"}${search}`),
      308,
    );
  }

  // Static assets, image optimization, API routes and metadata
  // files pass through untouched.
  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/_vercel/") ||
    pathname.startsWith("/api/") ||
    isMetadataPath(pathname)
  ) {
    return NextResponse.next();
  }

  // Rewrite to the real /links/* route; the visitor's URL stays
  // root-level. RSC rewrite headers propagate automatically.
  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/links" : `/links${pathname}`;
  return NextResponse.rewrite(url);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hostname = requestHostname(request);

  if (hostname === LINKS_HOST) {
    return handleLinksHost(request);
  }

  if (hostname === ADMIN_HOST) {
    return handleAdminHost(request);
  }

  // The admin portal lives on the admin subdomain only. On the main
  // domain /admin moves there: /admin → the dashboard,
  // /admin/releases → /releases, and so on. Localhost and preview
  // deployments keep the old /admin paths so the portal stays
  // testable before it is live; the rule applies to the main domain
  // only.
  if (
    (hostname === MAIN_HOST || hostname === WWW_HOST) &&
    (pathname === "/admin" || pathname.startsWith("/admin/"))
  ) {
    const stripped =
      pathname === "/admin" ? "/" : pathname.slice("/admin".length);
    const url = new URL(
      `https://${ADMIN_HOST}${stripped}${request.nextUrl.search}`,
    );
    return NextResponse.redirect(url, 308);
  }

  return NextResponse.next();
}

export const config = {
  // The proxy must see every request: the admin host is
  // distinguished by hostname, not by path, so a path-scoped matcher
  // cannot catch it. The function itself is cheap for non-admin
  // paths — a few string checks, no database calls — and returns
  // next() immediately, so static assets and public pages are
  // unaffected.
  matcher: ["/:path*"],
};
