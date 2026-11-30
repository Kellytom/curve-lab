import assert from "node:assert/strict";
import { test } from "node:test";

import { DEFAULT_SCALE, STEPS, nextScale, normaliseScale } from "../../app/src/lib/type-scale.ts";

/**
 * Operator, 2026-11-30: "put a +- button in every astro css so wiwiwig what i want is
 * what i get: 1/2 margins and type that gets bigger or smaller depending on my needs".
 *
 * The buttons step through a ladder; the margin does not move because app-shell.css
 * divides the padding by the same scale. These tests check the ladder, not the browser:
 * `app/scripts/check-pages.mjs` proves the control exists and the rendered margin.
 */

test("the ladder starts at 70% and ends at 200%, with 100% as the page as written", () => {
  assert.equal(STEPS[0], 0.7);
  assert.equal(STEPS.at(-1), 2);
  assert.ok(STEPS.includes(DEFAULT_SCALE));
});

test("A+ moves one step up and A- one step down", () => {
  assert.equal(nextScale(1, 1), 1.1);
  assert.equal(nextScale(1, -1), 0.9);
  assert.equal(nextScale(1.1, 1), 1.2);
  assert.equal(nextScale(1.1, -1), 1);
});

test("a hand-set size still moves one notch", () => {
  assert.equal(nextScale(1.13, 1), 1.2);
  assert.equal(nextScale(1.13, -1), 1.1);
});

test("the ends of the ladder stay put instead of wrapping", () => {
  assert.equal(nextScale(2, 1), 2);
  assert.equal(nextScale(0.7, -1), 0.7);
});

test("a saved scale outside 50%-250% falls back to 100%", () => {
  assert.equal(normaliseScale(1.3), 1.3);
  assert.equal(normaliseScale(Number.NaN), 1);
  assert.equal(normaliseScale(0.1), 1);
  assert.equal(normaliseScale(9), 1);
});
