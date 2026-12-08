// The Bernstein basis on /chebyshev-search/: every polynomial is a Bézier of its own degree.
//
// The operator, 2026-12-08: "is there any relationship between our found curves and high degree
// beziers? ... right now all i see is they are both polynomials." The relationship is identity: the
// power and Bernstein bases span the same space, and the change is exact. These tests pin the two
// directions, degree elevation, and the de Casteljau split.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  bezierToPower,
  elevate,
  powerToBezier,
  q,
  qParse,
  qText,
  split,
} from "../../app/src/lib/bezier-form.ts";
import { chebRows } from "../../app/src/lib/chebyshev-joins.ts";

const text = (rows: ReturnType<typeof powerToBezier>): string => rows.map(qText).join(",");

test("a linear polynomial's control points are its two values", () => {
  // P(t) = 3 − 2t on [0,1]: P(0) = 3, P(1) = 1
  const b = powerToBezier(["3", "-2"]);
  assert.equal(text(b), "3,1");
});

test("power → Bernstein → power is the identity for T4 and T7", () => {
  for (const n of [4, 7]) {
    const rows = chebRows(n).map(String);
    assert.equal(text(bezierToPower(powerToBezier(rows))), rows.join(","));
  }
});

test("degree elevation keeps the curve and adds one control point", () => {
  const b = powerToBezier(chebRows(4).map(String));
  const e = elevate(b);
  assert.equal(e.length, b.length + 1);
  // the elevated list is the same polynomial, with a zero top coefficient
  const back = bezierToPower(e).map(qText);
  assert.equal(back.slice(0, b.length).join(","), chebRows(4).map(String).join(","));
  assert.equal(back[back.length - 1], "0");
});

test("the de Casteljau split puts the join where it says", () => {
  const b = powerToBezier(chebRows(4).map(String));
  const at = qParse("1/2");
  const { left, right } = split(b, at);
  // the ends are unchanged, and the split point is the curve at u
  assert.equal(qText(left[0]), qText(b[0]));
  assert.equal(qText(right[right.length - 1]), qText(b[b.length - 1]));
  assert.equal(qText(left[left.length - 1]), qText(right[0]));
  // P(1/2) for T4(t): t = 1/2 → 8/16 − 8/4 + 1 = −1/2
  assert.equal(qText(left[left.length - 1]), "-1/2");
});

test("the Fig. 14 export carries the exact control points of a degree-13 curve", () => {
  const exp = JSON.parse(
    readFileSync(new URL("../../out/chebyshev/fig14.json", import.meta.url), "utf8"),
  ) as {
    bezier: { x: string[]; y: string[] };
    formula: { degree: { x: number; y: number } };
    deviation: { maxRelativeToSize: number };
  };
  assert.equal(exp.formula.degree.x, 13);
  assert.equal(exp.formula.degree.y, 10);
  assert.equal(exp.bezier.x.length, 14);
  assert.equal(exp.bezier.y.length, 11);
  // every control point is an exact fraction
  for (const c of [...exp.bezier.x, ...exp.bezier.y]) assert.match(c, /^-?\d+(\/\d+)?$/);
  assert.ok(exp.deviation.maxRelativeToSize < 1e-3, `deviation ${exp.deviation.maxRelativeToSize}`);
});

test("the cubic chains: three curves, the span counts and the measured error", () => {
  for (const [name, maxSpans] of [["t47", 40], ["t35", 30], ["mixed14", 30]] as Array<[string, number]>) {
    const exp = JSON.parse(
      readFileSync(new URL(`../../out/chebyshev/${name}.json`, import.meta.url), "utf8"),
    ) as {
      chain: { spans: number; worstError: number };
      bezierControls: { x: string[]; y: string[] };
    };
    assert.ok(exp.chain.spans > 0 && exp.chain.spans <= maxSpans, `${name}: ${exp.chain.spans} spans`);
    assert.ok(exp.chain.worstError < 1e-3, `${name}: error ${exp.chain.worstError}`);
    // both coordinates share one degree, so the controls pair up
    assert.equal(exp.bezierControls.x.length, exp.bezierControls.y.length, name);
  }
});
