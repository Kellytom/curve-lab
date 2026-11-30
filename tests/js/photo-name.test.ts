/**
 * The one naming rule. The fault it guards was found on the second pass over the
 * archive, 2026-11-29: every file the first pass had already named was proposed again
 * with the album slug in front, so a re-run would have produced `bw-bw-copy-of-mass-0002`
 * and `345-grid-345-grid-0028`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { proposedName, slugOf, stripSlugPrefix } from "../../scripts/lib/photo-name.ts";

test("an album becomes a slug a file can carry", () => {
  assert.equal(slugOf("Hotels mexico"), "hotels-mexico");
  assert.equal(slugOf("345 grid"), "345-grid");
  assert.equal(slugOf("Café & Bar"), "cafe-bar");
  assert.equal(slugOf(""), "unnamed");
});

test("a first-time proposal is the album slug and the stem", () => {
  assert.equal(proposedName("Hotels mexico", "IMG_7008", ".PNG"), "hotels-mexico-IMG_7008.png");
});

test("a file already named by the rule keeps its name", () => {
  assert.equal(proposedName("Bw", "bw-copy-of-mass-0002", ".jpg"), "bw-copy-of-mass-0002.jpg");
});

test("a doubled slug is reduced to one, however many times it repeats", () => {
  assert.equal(proposedName("345 grid", "345-grid-345-grid-0028", ".jpeg"), "345-grid-0028.jpeg");
  assert.equal(
    proposedName("Copy of Mass", "copy-of-mass-copy-of-mass-0005", ".jpg"),
    "copy-of-mass-0005.jpg",
  );
});

test("the strip only removes whole slug prefixes, never a word that merely starts the same", () => {
  assert.equal(stripSlugPrefix("bwd-0001", "bw"), "bwd-0001");
  assert.equal(stripSlugPrefix("bw-copy-of-mass", "bw"), "copy-of-mass");
});
