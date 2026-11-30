/**
 * The one repair a record may take: swapped width and height.
 *
 * The 2026-11-29 verify pass found 67 rows whose size disagreed with the file, and
 * every one was a portrait HEIC recorded 3000×2250 while the file is 2250×3000. A
 * genuine sampling difference (a rotated display size) must not be "repaired"; a swap
 * is arithmetic and may be.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { repairSwap } from "../../scripts/lib/photo-verify.ts";

test("a swapped pair is repaired to what the file holds", () => {
  assert.deepEqual(repairSwap({ width: 3000, height: 2250 }, { width: 2250, height: 3000 }), {
    width: 2250,
    height: 3000,
  });
});

test("a plain disagreement is reported, never repaired", () => {
  assert.equal(repairSwap({ width: 3000, height: 2250 }, { width: 2000, height: 1500 }), null);
});

test("a square and a missing size are left alone", () => {
  assert.equal(repairSwap({ width: 500, height: 500 }, { width: 500, height: 500 }), null);
  assert.equal(repairSwap({ width: 3000, height: null }, { width: 2250, height: 3000 }), null);
  assert.equal(repairSwap({ width: 3000, height: 2250 }, { width: null, height: 3000 }), null);
});
