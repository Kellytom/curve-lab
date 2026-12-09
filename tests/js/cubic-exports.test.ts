// /cubic-chains/: every exported chain is a real file pair, and the chosen figures pass
// the promise the page prints — at most 40 spans per chain, and an error under the
// tolerance that chain was exported with.
//
// The operator, 2026-12-08: "could yoi please make a page just for the curves exported to
// svg inkscape so i can keep track..." A page that lists files is only useful if the files
// are there; this test is what fails when one is half-exported.

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { cubicExports, exportFiles } from "../../app/src/lib/cubic-exports.ts";
import { repoRoot } from "../../app/src/lib/gallery.js";

const list = cubicExports();
const simpleList = cubicExports("out/chebyshev-simple");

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

test("every per-figure chain is inside its cap, and under its tolerance unless the degree rule binds", () => {
  for (const e of list.filter((x) => x.kind === "chain")) {
    assert.ok(e.tolerance !== undefined && e.tolerance > 0, `${e.id}: no tolerance recorded`);
    assert.equal(Math.max(e.widthMm ?? 0, e.heightMm ?? 0), 100, `${e.id}: the long side is not 100 mm`);
    assert.equal(e.svg.match(/scale\(1 -1\)/g)?.length, 1, `${e.id}: +y is not flipped exactly once`);
    for (const c of e.chains) {
      const cap = e.maxSpans ?? 40;
      assert.ok(c.spans > 0 && c.spans <= cap, `${e.id} · ${c.name}: ${c.spans} spans, cap ${cap}`);
      // the operator's span rule may trade the 0.1% tolerance for fewer spans; the card then
      // shows the previous chain in blue, and the degree-rule test checks that pairing
      if (!e.ruleApplied) assert.ok(c.percent / 100 < e.tolerance, `${e.id} · ${c.name}: ${c.percent}% against ${e.tolerance * 100}%`);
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

// ---------------------------------------------------------------- the chosen /exp/ panels

const expChosen = (() => {
  const notes = JSON.parse(
    readFileSync(path.join(repoRoot(), "workbench", "figure-notes.json"), "utf8"),
  ) as { figures: Array<{ id: string; page?: string; chosen?: boolean }> };
  return notes.figures.filter((f) => f.page === "/exp/" && f.chosen).map((f) => f.id);
})();

test("every chosen /exp/ panel is exported from its position formula", () => {
  // the operator, 2026-12-08: "at the bottom add some more from exp. first of all all the newly
  // chosen ones". A card that prints a speed pair would break THE SECOND RULE: a curve is x(t), y(t).
  assert.ok(expChosen.length >= 26, `only ${expChosen.length} chosen /exp/ panels in the mirror`);
  for (const id of expChosen) {
    const e = list.find((x) => x.id === id);
    assert.ok(e, `${id}: no export card`);
    assert.equal(e.collection, "exp", `${id}: not in the From /exp/ group`);
    assert.ok(e.formula.x.startsWith("x = "), `${id}: x(t) is not printed`);
    assert.ok(e.formula.y.startsWith("y = "), `${id}: y(t) is not printed`);
    assert.doesNotMatch(`${e.formula.x} ${e.formula.y}`, /[xy]′|speed/i, `${id}: the curve is presented as a derivative`);
    assert.ok(e.chains.length > 0, `${id}: no chain`);
  }
});

test("the two /exp/ details are windows, and the parent that exists sits beside its detail", () => {
  // Fig. 5 is a window on a chosen curve, so it is placed after that card and marked [CZ].
  // Fig. 36's panel is not a chosen figure, so its window stands alone: it is marked [CZ],
  // but there is no parent card to sit beside.
  const cases: Array<{ id: string; parent?: string }> = [
    { id: "exp-detail-fig5-centre-c-0057-thirteenth", parent: "c-0057-thirteenth" },
    { id: "exp-detail-fig36-composed-t4-g-t7-rot" },
  ];
  for (const { id, parent } of cases) {
    const e = list.find((x) => x.id === id);
    assert.ok(e, `${id}: the detail export is missing`);
    assert.equal(e.zoom, true, `${id}: not marked a zoom`);
    if (parent) {
      assert.equal(e.copyOf, parent, `${id}: parent is not ${parent}`);
      assert.ok(list.some((x) => x.id === parent), `${parent}: the parent has no card`);
    } else {
      assert.equal(e.copyOf, undefined, `${id}: names a parent that is not on the page`);
    }
  }
});

test("the degree rule: at most power + 1 spans, and a big error shows the blue chain", () => {
  // the operator, 2026-12-09: "no more than the highest power+1 for the number of beziers...
  // if the error is big, you can show the old curve as 50% gray behind the new curve black"
  const ruled = simpleList.filter((e) => e.kind === "chain" && e.spanRule);
  assert.ok(ruled.length > 0, "no export records the span rule");
  for (const e of ruled) {
    const r = e.spanRule!;
    assert.equal(r.target, r.degree + 1, `${e.id}: the target is not degree + 1`);
    assert.ok(e.spans <= r.target, `${e.id}: ${e.spans} spans over its rule of ${r.target}`);
    if (r.errorPercent >= 0.1) {
      assert.equal(e.underlay?.shown, true, `${e.id}: ${r.errorPercent}% without the blue previous chain`);
      assert.ok(e.svg.includes("chain-underlay"), `${e.id}: the blue path is missing`);
      assert.ok(e.svg.includes("#0000ff"), `${e.id}: the previous path is not 50% blue`);
    } else {
      assert.ok(!e.underlay?.shown, `${e.id}: a blue chain under an error below 0.1%`);
    }
  }
});

test("the plain ledger is the 0.1% set: no rule, no blue, a 0.25 mm line", () => {
  // the operator, 2026-12-09: keep /cubic-chains/ as it was; the experiments belong on the simple page.
  for (const e of list.filter((x) => x.kind === "chain")) {
    assert.equal(e.spanRule, undefined, `${e.id}: the degree rule leaked into the plain ledger`);
    assert.equal(e.underlay, undefined, `${e.id}: a blue underlay leaked into the plain ledger`);
    assert.ok(!e.svg.includes("chain-underlay"), `${e.id}: the plain SVG has a blue path`);
    assert.ok(e.svg.includes('stroke-width="0.25"'), `${e.id}: the plain line is not 0.25 mm`);
    for (const c of e.chains) {
      assert.ok(e.tolerance !== undefined && c.percent / 100 < e.tolerance, `${e.id}: ${c.percent}% over the 0.1% ledger`);
    }
  }
});

test("the simple set is the rule's own: its own folder, 2 pt line, blue comparison", () => {
  for (const e of simpleList.filter((x) => x.kind === "chain")) {
    assert.ok(e.svg.includes('stroke-width="0.705556"'), `${e.id}: the simple line is not 2 pt`);
    const files = exportFiles(e.id, "out/chebyshev-simple");
    assert.ok(files.svg.startsWith("out/chebyshev-simple/"), `${e.id}: the simple card points at the wrong folder`);
    assert.ok(existsSync(path.join(repoRoot(), files.svg)), `${e.id}: ${files.svg} missing`);
  }
  // the plain ledger's c-0058a must not be the simple one
  const plain = list.find((e) => e.id === "c-0058a");
  const simple = simpleList.find((e) => e.id === "c-0058a");
  assert.ok(plain && simple);
  assert.ok(plain.spans > simple.spans, "the plain c-0058a is not the finer chain");
});

test("the simple set prints positions, never a derivative standing in for the curve", () => {
  // the operator, 2026-12-09: "the derivative is by definition derivative, meaning coming from
  // something else". A PH card may state the pair as a property; it never presents it as the curve.
  for (const e of simpleList.filter((x) => x.kind === "chain")) {
    assert.ok(!e.formula.x.includes("∫") && !e.formula.y.includes("∫"), `${e.id}: the card prints an integral as the curve`);
  }
});

test("a trim keeps its parent and its zoom badge", () => {  // re-exporting the five trims once dropped copyOf from their JSONs, and five [CZ] badges
  // disappeared while the cards stayed; this names the six pairs so it cannot happen silently
  const pairs: Array<[string, string]> = [
    ["c-0022a", "c-0022"],
    ["c-0028a", "c-0028"],
    ["c-0057a", "c-0057"],
    ["c-0057c", "c-0057b"],
    ["c-0058a", "c-0058"],
    ["fig50c", "fig50b"],
  ];
  for (const [id, parent] of pairs) {
    const e = list.find((x) => x.id === id);
    assert.ok(e, `${id}: no card`);
    assert.equal(e.zoom, true, `${id}: not marked a zoom`);
    assert.equal(e.copyOf, parent, `${id}: parent is not ${parent}`);
  }
});
