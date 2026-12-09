// /cubic-chains/: every exported chain is a real file pair, and the chosen figures pass
// the promise the page prints — at most 40 spans per chain, and an error under the
// tolerance that chain was exported with.
//
// The operator, 2026-12-08: "could yoi please make a page just for the curves exported to
// svg inkscape so i can keep track..." A page that lists files is only useful if the files
// are there; this test is what fails when one is half-exported.

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { cubicExports, exportFiles } from "../../app/src/lib/cubic-exports.ts";
import { repoRoot } from "../../app/src/lib/gallery.js";

const list = cubicExports();

test("the chosen figures lead the page, and each has its SVG and JSON", () => {
  assert.deepEqual(
    list.slice(0, 4).map((e) => e.id),
    ["14b", "14c", "14d", "fig13"],
  );
  for (const e of list) {
    const files = exportFiles(e.id);
    assert.ok(existsSync(path.join(repoRoot(), files.svg)), `${e.id}: ${files.svg} missing`);
    assert.ok(e.svg.startsWith("<svg"), `${e.id}: the SVG markup did not load`);
    if (files.json) assert.ok(existsSync(path.join(repoRoot(), files.json)), `${e.id}: ${files.json} missing`);
  }
});

test("every per-figure chain is inside the 40-span cap and under its tolerance", () => {
  for (const e of list.filter((x) => x.kind === "chain")) {
    assert.ok(e.tolerance !== undefined && e.tolerance > 0, `${e.id}: no tolerance recorded`);
    assert.equal(Math.max(e.widthMm ?? 0, e.heightMm ?? 0), 100, `${e.id}: the long side is not 100 mm`);
    assert.equal(e.svg.match(/scale\(1 -1\)/g)?.length, 1, `${e.id}: +y is not flipped exactly once`);
    for (const c of e.chains) {
      const cap = e.maxSpans ?? 40;
      assert.ok(c.spans > 0 && c.spans <= cap, `${e.id} · ${c.name}: ${c.spans} spans, cap ${cap}`);
      assert.ok(c.percent / 100 < e.tolerance, `${e.id} · ${c.name}: ${c.percent}% against ${e.tolerance * 100}%`);
    }
  }
});

test("every export names its formula, and the numbers are read, not typed", () => {
  for (const e of list.filter((x) => x.kind !== "working drawing")) {
    assert.ok(e.formula.x.length > 0, `${e.id}: no x formula`);
    assert.ok(e.formula.y.length > 0, `${e.id}: no y formula`);
    assert.ok(e.chains.length > 0, `${e.id}: no chain`);
  }
});

test("the artboard is written in millimetres, not store-grid units", () => {
  // the record's coordinates are on the store grid (10^7 units); a renderer draws those into a
  // viewBox that large shifted some curves out of their own frame. The file's frame starts at 0 0.
  // fig14 is the older station-based export (kind "earlier export"): its frame is in small
  // model units, so it renders correctly; this rule is the chain writer's
  for (const e of list.filter((x) => x.kind === "chain")) {
    assert.ok(e.svg.includes('viewBox="0 0 '), `${e.id}: viewBox does not start at 0 0`);
    assert.equal(e.svg.match(/scale\(1 -1\)/g)?.length, 1, `${e.id}: the flip is not exactly once`);
  }
});
