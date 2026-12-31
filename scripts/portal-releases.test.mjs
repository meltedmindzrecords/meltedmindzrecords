/*
 * Fixture tests for the portal -> website release merge logic.
 * Run with: npm test   (node --test scripts/portal-releases.test.mjs)
 * Fixtures only -- no live data, no network.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  isPublicPortalReleaseRow,
  mergeReleases,
  releaseDateKey,
} from "../src/lib/portalReleases.ts";

const cmsRelease = {
  slug: "still-with-me",
  title: "Still With Me",
  artist: "B1AK3",
  releaseDate: "July 28, 2026",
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
