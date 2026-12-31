/*
 * Fixture tests for the derived catalogue system (src/lib/catalogue.ts).
 * Run with: npm test   (node --test scripts/)
 * Fixtures only -- no live data, no network.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  behindTheScenesNotes,
  campaignStatus,
  catalogueCodeFor,
  catalogueCodes,
  groupReleasesByYear,
  parseReleaseDate,
  usableImage,
} from "../src/lib/catalogue.ts";

const release = (slug, title, releaseDate, extra = {}) => ({
  slug,
  title,
  artist: "Fixture Artist",
  type: "Single",
  releaseDate,
  ...extra,
});

test("parseReleaseDate accepts ISO and display dates, rejects the rest", () => {
  assert.deepEqual(parseReleaseDate("2026-07-28"), { year: 2026, month: 7, day: 28, key: "2026-07-28" });
  assert.equal(parseReleaseDate("July 28, 2026")?.key, "2026-07-28");
  assert.equal(parseReleaseDate("Jul 8, 2026")?.key, "2026-07-08");
  assert.equal(parseReleaseDate(""), null);
  assert.equal(parseReleaseDate(null), null);
  assert.equal(parseReleaseDate("Coming soon"), null);
  assert.equal(parseReleaseDate("2026-13-01"), null);
});

test("catalogue codes are MMR-YYYY-NNN by release-date order within the year", () => {
  const releases = [
    release("nov", "November Song", "November 12, 2026"),
    release("apr", "April Song", "April 24, 2026"),
    release("sep", "September Song", "2026-09-11"),
    release("jan27", "January Song", "January 7, 2027"),
  ];
  const codes = catalogueCodes(releases);
  assert.equal(codes.get("apr"), "MMR-2026-001");
  assert.equal(codes.get("sep"), "MMR-2026-002");
  assert.equal(codes.get("nov"), "MMR-2026-003");
  // The counter resets each year.
  assert.equal(codes.get("jan27"), "MMR-2027-001");
});

test("same-day releases get deterministic codes regardless of input order", () => {
  const a = release("b-side", "B Side", "January 21, 2027");
  const b = release("a-side", "A Side", "January 21, 2027");
  assert.equal(catalogueCodes([a, b]).get("a-side"), "MMR-2027-001");
  assert.equal(catalogueCodes([b, a]).get("a-side"), "MMR-2027-001");
  assert.equal(catalogueCodes([b, a]).get("b-side"), "MMR-2027-002");
});

test("undated releases get no code instead of an invented one", () => {
  const releases = [release("tba", "Untitled", ""), release("dated", "Dated", "May 1, 2026")];
  assert.equal(catalogueCodes(releases).has("tba"), false);
  assert.equal(catalogueCodeFor(releases, "tba"), null);
  assert.equal(catalogueCodeFor(releases, "dated"), "MMR-2026-001");
  assert.equal(catalogueCodeFor(releases, "missing"), null);
});

test("groupReleasesByYear is newest year first, undated last", () => {
  const groups = groupReleasesByYear([
    release("old", "Old", "April 24, 2026"),
    release("new", "New", "January 7, 2027"),
    release("mid", "Mid", "November 12, 2026"),
    release("tba", "Untitled", ""),
  ]);
  assert.deepEqual(groups.map((g) => g.year), ["2027", "2026", "Undated"]);
  assert.deepEqual(groups[1].releases.map((r) => r.slug), ["mid", "old"]);
});

test("behindTheScenesNotes only uses real dated release copy", () => {
  const notes = behindTheScenesNotes([
    release("one", "One", "April 24, 2026", { about: "Written in one night." }),
    release("two", "Two", "November 12, 2026", { shortDescription: "Cut live to tape." }),
    release("three", "Three", "September 11, 2026", {}),
    release("four", "Four", "", { about: "Undated copy must not appear." }),
    release("five", "Five", "July 2, 2027", { description: "Written in one night." }),
  ]);
  // Newest first, copy-less and undated releases skipped, duplicate
  // copy ("Written in one night.") used once.
  assert.deepEqual(notes.map((n) => n.slug), ["five", "two"]);
  assert.equal(notes[1].note, "Cut live to tape.");
  assert.equal(behindTheScenesNotes([]).length, 0);
});

test("campaignStatus never claims an unreleased record is out", () => {
  assert.equal(campaignStatus(false, "April 24, 2026"), "Available now");
  assert.equal(campaignStatus(true, "January 7, 2027"), "Out January 7, 2027");
  assert.equal(campaignStatus(true, ""), "Coming soon");
});

test("usableImage rejects empty and fallback-logo artwork", () => {
  assert.equal(usableImage("https://cdn.example.com/photo.jpg"), "https://cdn.example.com/photo.jpg");
  assert.equal(usableImage(""), null);
  assert.equal(usableImage(null), null);
  assert.equal(usableImage("/logo/Melted.Mindz.Records-Logo.jpg"), null);
});
