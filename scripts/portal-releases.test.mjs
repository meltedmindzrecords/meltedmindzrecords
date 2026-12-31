/*
 * Fixture tests for the portal -> website release merge logic.
 * Run with: npm test   (node --test scripts/portal-releases.test.mjs)
 * Fixtures only -- no live data, no network.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  FALLBACK_LOGO_PATH,
  isPlaceholderCover,
  isPublicPortalReleaseRow,
  linkedCmsRow,
  mergeReleases,
  newPortalReleases,
  orphanedPulledRows,
  portalPullState,
  portalSnapshotOf,
  realCover,
  releaseDateKey,
} from "../src/lib/portalReleases.ts";
import { numId, opt, optUrl, slugify, str } from "../src/lib/rows.ts";

const cmsRelease = {
  slug: "still-with-me",
  title: "Still With Me",
  artist: "B1AK3",
  releaseDate: "July 28, 2026",
  cover: "https://cdn.example.com/cms-cover.jpg",
};

test("only Approved/Scheduled/Live dated portal rows are public", () => {
  for (const status of ["Approved", "Scheduled", "Live"]) {
    assert.equal(
      isPublicPortalReleaseRow({ status, release_date: "2026-07-28" }),
      true,
      status
    );
  }
  // The view's WHERE clause excludes these in SQL; the client-side
  // guard must agree, so an In review release can never reach the site.
  for (const status of ["In review", "Submitted", "Changes requested", "", null]) {
    assert.equal(
      isPublicPortalReleaseRow({ status, release_date: "2026-07-28" }),
      false,
      String(status)
    );
  }
  // Approved but undated is held until dated/scheduled.
  assert.equal(isPublicPortalReleaseRow({ status: "Approved", release_date: null }), false);
  assert.equal(isPublicPortalReleaseRow({ status: "Live", release_date: "  " }), false);
});

test("releaseDateKey equates ISO and display dates", () => {
  assert.equal(releaseDateKey("2026-07-28"), "2026-07-28");
  assert.equal(releaseDateKey("July 28, 2026"), "2026-07-28");
  assert.equal(releaseDateKey("July 8, 2026"), "2026-07-08");
  assert.notEqual(releaseDateKey("July 29, 2026"), releaseDateKey("2026-07-28"));
});

test("CMS wins a duplicate matched by title+artist+date", () => {
  const portalCopy = {
    slug: "still-with-me-42",
    title: "Still With Me!",
    artist: "b1ak3",
    releaseDate: "2026-07-28",
  };
  const merged = mergeReleases([cmsRelease], [portalCopy]);
  assert.deepEqual(merged, [cmsRelease]);
});

test("CMS wins a duplicate matched by slug alone", () => {
  const portalCopy = {
    slug: "Still-With-Me",
    title: "A Different Title",
    artist: "Someone Else",
    releaseDate: "2027-01-01",
  };
  assert.deepEqual(mergeReleases([cmsRelease], [portalCopy]), [cmsRelease]);
});

test("a genuinely new portal release is appended", () => {
  const portalNew = {
    slug: "new-song-7",
    title: "New Song",
    artist: "B1AK3",
    releaseDate: "2027-02-01",
  };
  assert.deepEqual(mergeReleases([cmsRelease], [portalNew]), [cmsRelease, portalNew]);
});

test("same title and artist on a different date is not a duplicate", () => {
  const reRelease = {
    slug: "still-with-me-99",
    title: "Still With Me",
    artist: "B1AK3",
    releaseDate: "2027-07-28",
  };
  assert.equal(mergeReleases([cmsRelease], [reRelease]).length, 2);
});

test("empty sources merge cleanly (fallback semantics live in getReleases)", () => {
  assert.deepEqual(mergeReleases([], []), []);
  assert.deepEqual(mergeReleases([], [cmsRelease]), [cmsRelease]);
  assert.deepEqual(mergeReleases([cmsRelease], []), [cmsRelease]);
});

const portalRow = {
  id: 42,
  slug: "still-with-me-42",
  title: "Still With Me",
  artist: "B1AK3",
  artist_id: 2,
  artist_slug: "b1ak3",
  type: "Single",
  status: "Scheduled",
  release_date: "2027-01-15",
  cover_url: "https://example.com/cover.jpg",
  spotify_url: null,
  apple_music_url: null,
  youtube_url: null,
};

test("pull state: not pulled, pulled, update available, hidden", () => {
  assert.equal(portalPullState(portalRow, []), "not-pulled");
  const pulled = {
    id: 7,
    slug: "still-with-me-42",
    visible: true,
    portal_release_id: 42,
    portal_snapshot: portalSnapshotOf(portalRow),
  };
  assert.equal(portalPullState(portalRow, [pulled]), "pulled");
  assert.equal(linkedCmsRow(portalRow, [pulled]).id, 7);
  // Artist Tools changed the cover after the pull.
  assert.equal(
    portalPullState({ ...portalRow, cover_url: "https://example.com/new.jpg" }, [pulled]),
    "update-available"
  );
  // Status moved Scheduled -> Live is also an update to pull.
  assert.equal(
    portalPullState({ ...portalRow, status: "Live" }, [pulled]),
    "update-available"
  );
  assert.equal(
    portalPullState(portalRow, [{ ...pulled, visible: false }]),
    "pulled-hidden"
  );
  // A hand-made CMS duplicate is not the linked row.
  assert.equal(
    portalPullState(portalRow, [{ id: 9, slug: "still-with-me-42", portal_release_id: null }]),
    "not-pulled"
  );
});

test("orphaned pulled rows are flagged, hand-made rows are not", () => {
  const cms = [
    { id: 7, portal_release_id: 42 },
    { id: 8, portal_release_id: 99 },
    { id: 9, portal_release_id: null },
  ];
  assert.deepEqual(orphanedPulledRows([portalRow], cms).map((r) => r.id), [8]);
  assert.deepEqual(orphanedPulledRows([], cms).map((r) => r.id), [7, 8]);
});

test("pull-all imports new only: pulled and hand-made copies skipped", () => {
  const fresh = { ...portalRow, id: 43, slug: "new-song-43", title: "New Song" };
  const handMade = { ...portalRow, id: 44, slug: "hand-made-44", title: "Hand Made" };
  const cms = [
    { id: 7, slug: "still-with-me-42", visible: true, portal_release_id: 42, portal_snapshot: portalSnapshotOf(portalRow) },
    // Hand-made CMS copy of handMade (title+artist+date match, unlinked).
    { id: 8, slug: "hand-made", title: "Hand Made", artist: "B1AK3", release_date: "2027-01-15", portal_release_id: null },
  ];
  assert.deepEqual(
    newPortalReleases([portalRow, fresh, handMade], cms).map((r) => r.id),
    [43]
  );
  // Nothing new -> pull-all imports nothing, duplicates nothing.
  assert.deepEqual(newPortalReleases([portalRow, handMade], cms), []);
});


test("feat. title variants are the same release (the duplicate Drown)", () => {
  const handMade = {
    slug: "drown",
    title: "Drown",
    artist: "Okay Boomhauer",
    releaseDate: "November 12, 2026",
  };
  for (const title of [
    "Drown (feat. Gutzombie)",
    "Drown [ft Gutzombie]",
    "Drown - featuring Gutzombie",
    "Drown feat. Gutzombie",
  ]) {
    const portalCopy = {
      slug: "drown-feat-gutzombie-11",
      title,
      artist: "Okay Boomhauer",
      releaseDate: "2026-11-12",
    };
    // Main site: CMS copy wins, portal fallback copy is not appended.
    assert.deepEqual(mergeReleases([handMade], [portalCopy]), [handMade], title);
  }
  // Different base title, artist, or date still does not merge.
  for (const other of [
    { slug: "drowning-1", title: "Drowning (feat. Gutzombie)", artist: "Okay Boomhauer", releaseDate: "2026-11-12" },
    { slug: "drown-2", title: "Drown (feat. Gutzombie)", artist: "Someone Else", releaseDate: "2026-11-12" },
    { slug: "drown-3", title: "Drown (feat. Gutzombie)", artist: "Okay Boomhauer", releaseDate: "2027-11-12" },
  ]) {
    assert.equal(mergeReleases([handMade], [other]).length, 2, other.slug);
  }
});

test("deleted in Admin stays deleted: suppressed never re-pulls", () => {
  const drown = {
    ...portalRow,
    id: 11,
    slug: "drown-feat-gutzombie-11",
    title: "Drown (feat. Gutzombie)",
    artist: "Okay Boomhauer",
    release_date: "2026-11-12",
    suppressed: true,
  };
  // CMS copy deleted -> no linked row, but tombstone keeps it out.
  assert.equal(portalPullState(drown, []), "suppressed");
  assert.deepEqual(newPortalReleases([drown], []), []);
  // Restored (tombstone removed) -> pullable again.
  assert.deepEqual(
    newPortalReleases([{ ...drown, suppressed: false }], []).map((r) => r.id),
    [11]
  );
  // Hand-made "Drown" in Admin also blocks re-import of the feat. copy.
  const cms = [
    { id: 5, slug: "drown", title: "Drown", artist: "Okay Boomhauer", release_date: "2026-11-12", portal_release_id: null },
  ];
  assert.deepEqual(newPortalReleases([{ ...drown, suppressed: false }], cms), []);
});

const PORTAL_COVER = "https://example.supabase.co/storage/v1/object/public/portal-covers/drown.jpg";

test("placeholder covers are recognised; real covers pass through", () => {
  for (const cover of ["", "  ", null, undefined, FALLBACK_LOGO_PATH,
    "https://www.meltedmindzrecords.com/logo/Melted.Mindz.Records-Logo.jpg"]) {
    assert.equal(isPlaceholderCover(cover), true, String(cover));
    assert.equal(realCover(cover), null, String(cover));
  }
  assert.equal(isPlaceholderCover(PORTAL_COVER), false);
  assert.equal(realCover(PORTAL_COVER), PORTAL_COVER);
});

test("CMS duplicate with only the fallback logo takes the portal cover", () => {
  const cmsNoCover = { ...cmsRelease, cover: FALLBACK_LOGO_PATH, description: "CMS copy" };
  const portalCopy = {
    slug: "still-with-me-42",
    title: "Still With Me!",
    artist: "b1ak3",
    releaseDate: "2026-07-28",
    cover: PORTAL_COVER,
    description: "Portal copy",
  };
  const merged = mergeReleases([cmsNoCover], [portalCopy]);
  // CMS row kept wholesale (slug, description, ...), cover backfilled.
  assert.deepEqual(merged, [{ ...cmsNoCover, cover: PORTAL_COVER }]);
  // Inputs are not mutated.
  assert.equal(cmsNoCover.cover, FALLBACK_LOGO_PATH);
});

test("cover backfill also applies on a slug-only match and an empty CMS cover", () => {
  const cmsNoCover = { ...cmsRelease, cover: "" };
  const portalCopy = {
    slug: "Still-With-Me",
    title: "A Different Title",
    artist: "Someone Else",
    releaseDate: "2027-01-01",
    cover: PORTAL_COVER,
  };
  assert.deepEqual(mergeReleases([cmsNoCover], [portalCopy]), [
    { ...cmsNoCover, cover: PORTAL_COVER },
  ]);
});

test("a real CMS cover is never overwritten by the portal copy", () => {
  const portalCopy = {
    slug: "still-with-me-42",
    title: "Still With Me",
    artist: "B1AK3",
    releaseDate: "2026-07-28",
    cover: PORTAL_COVER,
  };
  assert.deepEqual(mergeReleases([cmsRelease], [portalCopy]), [cmsRelease]);
});

test("a placeholder portal cover backfills nothing", () => {
  const cmsNoCover = { ...cmsRelease, cover: FALLBACK_LOGO_PATH };
  const portalCopy = {
    slug: "still-with-me-42",
    title: "Still With Me",
    artist: "B1AK3",
    releaseDate: "2026-07-28",
    cover: FALLBACK_LOGO_PATH,
  };
  assert.deepEqual(mergeReleases([cmsNoCover], [portalCopy]), [cmsNoCover]);
});

test("shared row normalisation: str/opt/numId/slugify", () => {
  assert.equal(str("  Drown  "), "Drown");
  assert.equal(str("   ", "fallback"), "fallback");
  assert.equal(str(42), "");
  assert.equal(opt("  https://example.com  "), "https://example.com");
  assert.equal(opt(""), null);
  assert.equal(opt(null), null);
  assert.equal(numId(7), 7);
  assert.equal(numId("42"), 42);
  assert.equal(numId("4.2"), null);
  assert.equal(numId(null), null);
  assert.equal(slugify("Still With Me!"), "still-with-me");
  assert.equal(slugify("  Drown (feat. Gutzombie) "), "drown-feat-gutzombie");
});

test("optUrl only allows https and site-relative URLs", () => {
  assert.equal(optUrl("https://open.spotify.com/track/x"), "https://open.spotify.com/track/x");
  assert.equal(optUrl("/release covers/drown.jpg"), "/release covers/drown.jpg");
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "http://example.com", "//evil.example.com", "not a url", "", null]) {
    assert.equal(optUrl(bad), null, String(bad));
  }
});
