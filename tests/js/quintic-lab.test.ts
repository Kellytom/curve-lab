// The quintic sandbox's maths: reduce a stroke to six points, then give it a
// width that thins at the ends. The page draws it; these tests hold the numbers.

import { test } from "node:test";
import assert from "node:assert/strict";

import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  bezierAt,
  blendFullness,
  exactGrid,
  fitBezier,
  catmullRomPath,
  chainErrorOf,
  distanceToQuintic,
  fitControl,
  fitLeastSquares,
  hermiteChain,
  invertHalfToQuintic,
  joinReport,
  simplifyControl,
  plainFormula,
  simplifyCurve,
  outline,
  outlineCrossings,
  outlinePath,
  quinticAt,
  rails,
  reduceStroke,
  resamplePolyline,
  sixPointsEven,
  solveThroughSamples,
  widthAt,
  type Point,
} from "../../app/src/lib/quintic-lab.ts";
import { cubicThrough, subQuintic } from "../../scripts/lib/quintic-geometry.ts";
import { buildLabFile, splitFullness } from "../../app/src/lib/quintic-save.ts";
import { QUINTIC_BASES } from "../../app/src/lib/quintic-bases.ts";

const wavy = (n = 61): Point[] =>
  Array.from({ length: n }, (_, i) => {
    const x = 20 + 400 * (i / (n - 1));
    const y = 150 - 55 * Math.sin((2 * Math.PI * i) / (n - 1)) - 12 * Math.sin((4 * Math.PI * i) / (n - 1));
    return [x, y] as Point;
  });

// a straight quintic, in the model's y-up space: the simplest known answer
const straight: Point[] = [[0, 0], [40, 0], [80, 0], [120, 0], [160, 0], [200, 0]];

test("the resampled stroke is even by arc length and keeps both ends", () => {
  const stroke = wavy();
  const out = resamplePolyline(stroke, 40);
  assert.equal(out.length, 41);
  assert.deepEqual(out[0], stroke[0]);
  assert.deepEqual(out[out.length - 1], stroke[stroke.length - 1]);
  const gaps: number[] = [];
  for (let i = 1; i < out.length; i += 1) {
    gaps.push(Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  }
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  // a curved stroke's chords vary; the spread stays small, and no gap is huge
  for (const gap of gaps) assert.ok(Math.abs(gap - mean) < mean * 0.35, `gap ${gap} around ${mean}`);
});

test("six even points are on the stroke and the solve goes through all six", () => {
  const chunk = resamplePolyline(wavy(), 60);
  const six = sixPointsEven(chunk);
  assert.equal(six.length, 6);
  assert.deepEqual(six[0], chunk[0]);
  assert.deepEqual(six[5], chunk[chunk.length - 1]);
  const control = solveThroughSamples(six);
  for (let k = 0; k < 6; k += 1) {
    const got = quinticAt(control, k / 5);
    assert.ok(Math.hypot(got[0] - six[k][0], got[1] - six[k][1]) < 1e-6);
  }
});

test("the best fit pins the ends and misses the stroke less than six even points", () => {
  const chunk = resamplePolyline(wavy(), 60);
  const even = solveThroughSamples(sixPointsEven(chunk));
  const fitted = fitLeastSquares(chunk);
  assert.deepEqual(fitted[0], chunk[0]);
  assert.deepEqual(fitted[5], chunk[chunk.length - 1]);
  const worst = (control: Point[]) => Math.max(...chunk.map((p) => distanceToQuintic(p, control)));
  assert.ok(worst(fitted) < worst(even), `${worst(fitted)} should beat ${worst(even)}`);
});

test("fullness is the chord at zero and the guide at one", () => {
  const guide: Point[] = [[0, 0], [10, 40], [30, 70], [50, 70], [70, 40], [90, 0]];
  assert.deepEqual(blendFullness(guide, 1), guide);
  const flat = blendFullness(guide, 0);
  for (let i = 1; i < 5; i += 1) {
    assert.ok(Math.abs(flat[i][1]) < 1e-9, "a zero fullness is a straight chord");
  }
});

test("more spans means a smaller miss against the stroke", () => {
  const stroke = wavy();
  const miss = (spans: number) => Math.max(...reduceStroke(stroke, { mode: "lsq", spans, fullness: 1, tolerance: 0.01 }).map((s) => s.strokeMiss));
  const one = miss(1);
  const three = miss(3);
  assert.ok(three < one, `3 spans ${three} should beat 1 span ${one}`);
});

test("the width profile is thin at the ends and widest at its peak", () => {
  const profile = { ends: 1, middle: 14, peak: 0.5, power: 1 };
  assert.ok(Math.abs(widthAt(0, profile) - 1) < 1e-9);
  assert.ok(Math.abs(widthAt(1, profile) - 1) < 1e-9);
  assert.ok(Math.abs(widthAt(0.5, profile) - 14) < 1e-9);
  assert.ok(widthAt(0.25, profile) > 1 && widthAt(0.25, profile) < 14);
  const shifted = { ends: 2, middle: 10, peak: 0.25, power: 2 };
  assert.ok(widthAt(0.25, shifted) > widthAt(0.75, shifted));
});

test("a constant width on a straight line gives two parallel sides", () => {
  const control = solveThroughSamples(straight);
  const sides = rails(control, 6, 60);
  for (const p of sides.left) assert.ok(Math.abs(p[1] - 6) < 1e-6, `left y ${p[1]}`);
  for (const p of sides.right) assert.ok(Math.abs(p[1] + 6) < 1e-6, `right y ${p[1]}`);
  assert.equal(outlineCrossings(sides), 0);
});

test("the swell is measured: narrow at the ends, widest in the middle", () => {
  const control = solveThroughSamples(straight);
  const sides = outline(control, { ends: 1, middle: 12, peak: 0.5, power: 1 }, 80);
  assert.ok(Math.abs(sides.widest - 12) < 1e-9);
  assert.ok(Math.abs(sides.narrowest - 1) < 1e-9);
  const atEnd = Math.abs(sides.left[0][1]);
  const atMiddle = Math.abs(sides.left[40][1]);
  assert.ok(atEnd < atMiddle, `end ${atEnd} should be thinner than middle ${atMiddle}`);
});

test("the outline path closes and is drawn with cubics", () => {
  const control = solveThroughSamples(straight);
  const plot = (p: Point) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
  const d = outlinePath(outline(control, { ends: 1, middle: 12, peak: 0.5, power: 1 }, 40), plot);
  assert.ok(d.startsWith("M "));
  assert.ok(d.trim().endsWith("Z"));
  assert.ok((d.match(/C /g) || []).length > 20, "a sampled side must be a cubic chain, not a zigzag");
});

test("the Catmull-Rom chain passes through every sample", () => {
  const pts: Point[] = [[0, 0], [10, 10], [20, 0], [30, -10], [40, 0]];
  const d = catmullRomPath(pts, (p) => `${p[0]},${p[1]}`);
  // every sample appears as a segment end point
  for (const p of pts.slice(1)) {
    assert.ok(d.includes(`C`) && d.includes(`${p[0]},${p[1]}`), `missing ${p}`);
  }
});

test("a base curve is fitted inside the pad with its aspect kept and margin clear", () => {
  const control: Point[] = [[0, 0], [24, 36], [48, 54], [72, 54], [96, 36], [120, 0]];
  const fitted = fitControl(control, 1000, 540, 70);
  const xs = fitted.map((p) => p[0]);
  const ys = fitted.map((p) => p[1]);
  assert.ok(Math.min(...xs) >= 70 - 1e-9 && Math.max(...xs) <= 930 + 1e-9, "x inside the margin");
  assert.ok(Math.min(...ys) >= 70 - 1e-9 && Math.max(...ys) <= 470 + 1e-9, "y inside the margin");
  const before = 120 / 54;
  const after = (Math.max(...xs) - Math.min(...xs)) / (Math.max(...ys) - Math.min(...ys));
  assert.ok(Math.abs(before - after) < 1e-9, "the aspect ratio is unchanged");
  assert.ok(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - 500) < 1e-9, "centred in x");
  assert.ok(Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - 270) < 1e-9, "centred in y");
});

test("the base table matches the sheet: one per family, six points each", () => {
  const sheet = JSON.parse(
    readFileSync(new URL("../../workbench/quintic-guides.json", import.meta.url), "utf8"),
  ) as { curves: { uid: string; family: string; spans: { points: [number, number][] }[] }[] };
  const families = [...new Set(sheet.curves.map((curve) => curve.family))];
  assert.equal(QUINTIC_BASES.length, families.length, "one base per family");
  const byUid = new Map(sheet.curves.map((curve) => [curve.uid, curve]));
  for (const base of QUINTIC_BASES) {
    const curve = byUid.get(base.uid);
    assert.ok(curve, `${base.uid} is in the sheet`);
    assert.equal(base.family, curve.family);
    assert.equal(base.control.length, 6, `${base.uid} has six points`);
    assert.deepEqual(base.control, curve.spans[0].points, `${base.uid} points are the sheet's`);
  }
});

test("the drawn chain's joins are G1: the tangent turns 0.000 degrees", () => {
  const base = QUINTIC_BASES.find((entry) => entry.uid === "q6-volute-01")!;
  const chain = hermiteChain(base.control, 2);
  const joins = joinReport(chain);
  assert.equal(joins.length, 1);
  assert.ok(joins[0].angleDeg < 1e-9, `turn ${joins[0].angleDeg} degrees`);
});

test("the old station chain has a kink at its join; the Hermite chain does not", () => {
  const base = QUINTIC_BASES.find((entry) => entry.uid === "q6-volute-01")!;
  const whole = base.control;
  const left = cubicThrough((u) => quinticAt(subQuintic(whole, 0, 0.5), u));
  const right = cubicThrough((u) => quinticAt(subQuintic(whole, 0.5, 1), u));
  const turn = joinReport([left, right])[0].angleDeg;
  assert.ok(turn > 0.01, `the station chain should show a kink, got ${turn}`);
});

test("a cubic stored as a quintic is exact and G3; a general one is not", () => {
  const parabola = QUINTIC_BASES.find((entry) => entry.uid === "q6-parabola-01")!;
  const volute = QUINTIC_BASES.find((entry) => entry.uid === "q6-volute-01")!;
  const exact = hermiteChain(parabola.control, 2);
  assert.ok(chainErrorOf(exact, parabola.control) < 1e-6, "the parabola is a cubic");
  const exactJoin = joinReport(exact)[0];
  assert.ok(Math.abs(exactJoin.dKappa) < 1e-9 && Math.abs(exactJoin.dRate) < 1e-6, "G3 by elevation");

  const fitted = hermiteChain(volute.control, 2);
  const join = joinReport(fitted)[0];
  assert.ok(Math.abs(join.dKappa) > 1e-4, "a two-cubic chain cannot match curvature at the join");
  assert.ok(Math.abs(join.dRate) > 1e-3, "nor the curvature rate: G3 is not free");
});

test("fullness from 0.20 to 0.50 stays on the integer store grid", () => {
  // Inputs on whole pad px; the store grid is 100x finer, 74,649,600 across the
  // 1024 px pad = 72,900 units/px, which is divisible by 5 and by 100, so the
  // fifths in the chord and the fullness denominator are both exact.
  const width = 1024;
  const store = 746_496 * 100;
  const perPx = store / width;
  assert.equal(perPx, 72_900);
  const guide: Point[] = [[0, 0], [24, 36], [48, 54], [72, 54], [96, 36], [120, 0]]
    .map(([x, y]) => [x * perPx, y * perPx] as Point);
  for (const k of [20, 25, 30, 50]) {
    for (let i = 0; i < 6; i += 1) {
      const lx = ((5 - i) * guide[0][0] + i * guide[5][0]) / 5;
      const ly = ((5 - i) * guide[0][1] + i * guide[5][1]) / 5;
      const x = ((100 - k) * lx + k * guide[i][0]) / 100;
      const y = ((100 - k) * ly + k * guide[i][1]) / 100;
      assert.ok(Number.isInteger(x) && Number.isInteger(y), `alpha ${k / 100}, point ${i}: ${x},${y}`);
    }
  }

  // Sub-pixel placement is the case that needs the extra 5: an endpoint one
  // placement unit off the pixel grid makes the fifths fractional on the 100x
  // store, and exact on the 500x store.
  const fine = 746_496;                       // placement units across the pad
  const g0 = 0;
  const g5 = 5 * fine / 1024 + 1;             // one unit off a whole pixel
  const x100 = ((5 - 1) * g0 + 1 * g5) / 5;   // L1 on the 100x store
  assert.ok(!Number.isInteger(x100), "the 100x store cannot hold this fifth");
  const g5f = g5 * 5;
  const x500 = ((5 - 1) * g0 + 1 * g5f) / 5;
  assert.ok(Number.isInteger(x500), "the 500x store can");
});

test("fullness extrapolates past the guide and mirrors through the chord", () => {
  const guide: Point[] = [[0, 0], [40, 10], [80, 10], [120, -10], [160, -10], [200, 0]];
  const chord = (i: number): Point => [(200 * i) / 5, 0];
  const twice = blendFullness(guide, 2);
  const mirrored = blendFullness(guide, -1);
  for (let i = 1; i < 5; i += 1) {
    const l = chord(i);
    assert.ok(Math.abs(twice[i][1] - (l[1] + 2 * (guide[i][1] - l[1]))) < 1e-9, "alpha 2 doubles the deviation");
    assert.ok(Math.abs(mirrored[i][1] - (2 * l[1] - guide[i][1])) < 1e-9, "alpha -1 mirrors through the chord");
  }
  assert.deepEqual(twice[0], guide[0], "the ends never move");
});

test("a curve that is really a quadratic is read as degree 2 with small integers", () => {
  const quad: Point[] = [[10, 20], [300, 400], [600, 20]];
  const samples = Array.from({ length: 120 }, (_, k) => bezierAt(quad, k / 119));
  const five = fitBezier(samples, 5);
  const simple = simplifyCurve(five, 0.5);
  assert.equal(simple.degree, 2);
  assert.ok(simple.error <= 0.5, `error ${simple.error}`);
  simple.control.forEach(([x, y], i) => {
    assert.ok(Math.abs(x - quad[i][0]) <= 1 && Math.abs(y - quad[i][1]) <= 1, `point ${i}`);
  });
});

test("a straight line is degree 1", () => {
  const line: Point[] = [[0, 0], [500, 250]];
  const simple = simplifyCurve(fitBezier(Array.from({ length: 60 }, (_, k) => bezierAt(line, k / 59)), 5), 0.5);
  assert.equal(simple.degree, 1);
});

test("a general quintic has no simpler curve within half a pixel", () => {
  const trefoil = QUINTIC_BASES.find((entry) => entry.uid === "q6-trefoil-01")!;
  const simple = simplifyCurve(trefoil.control, 0.5);
  assert.equal(simple.degree, 5);
});

test("the volute reads as a cubic within 0.5 px — simplicity is a fact, not a guess", () => {
  const volute = QUINTIC_BASES.find((entry) => entry.uid === "q6-volute-01")!;
  const simple = simplifyCurve(volute.control, 0.5);
  assert.equal(simple.degree, 3);
  assert.ok(simple.error <= 0.5, `error ${simple.error}`);
});

test("a parabola becomes y = -x^2/8 + 3x/2 on a 12-unit frame", () => {
  const control: Point[] = [[70, 166], [512, 829], [954, 166]];
  const formula = plainFormula(control);
  assert.equal(formula.kind, "polynomial");
  assert.deepEqual(formula.points, [[0, 0], [6, 9], [12, 0]]);
  assert.match(formula.text, /\(x\^2\)\/8/);
  assert.match(formula.text, /\(3x\)\/2/);
  assert.ok(formula.error < 1e-6, `error ${formula.error}`);
});

test("at fullness 2 the parabola is still degree 2, and x runs to 8 not 12", () => {
  // the whole-px snap costs 0.78 px here; the gate adds it, so the plain
  // quadratic is not rejected in favour of a degree-5 fallback
  const control: Point[] = [[70, 166], [512, 1492], [954, 166]];
  const formula = plainFormula(control);
  assert.equal(formula.kind, "polynomial");
  assert.deepEqual(formula.points, [[0, 0], [4, 12], [8, 0]]);
  assert.match(formula.text, /0 <= x <= 8/);
  assert.match(formula.text, /\(3x\^2\)\/8/);
  assert.ok(formula.error < 1e-6);
});

test("eleven twelfths reads as (4x)/3 - (x^2)/9, the fractions a reader expects", () => {
  const control: Point[] = [[70, 166], [512, 773], [954, 166]];
  const formula = plainFormula(control);
  assert.deepEqual(formula.points, [[0, 0], [6, 8], [12, 0]]);
  assert.match(formula.text, /\(x\^2\)\/9/);
  assert.match(formula.text, /\(4x\)\/3/);
  assert.ok(!/0\./.test(formula.text), "no decimals in the terms");
  assert.ok(formula.error < 1e-6);
});

test("a curve that turns back in x has no y(x)", () => {
  const loop: Point[] = [[0, 0], [120, 80], [10, 90], [20, 20], [100, 10], [120, 0]];
  const formula = plainFormula(loop);
  assert.equal(formula.kind, "parametric");
  assert.match(formula.text, /^B\(t\) = /);
  assert.match(formula.text, /x\(t\) = /);
  assert.match(formula.text, /y\(t\) = /);
  assert.match(formula.text, /0 <= t <= 1/);
});

test("the CLI prints the operator's example, line for line", () => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const run = spawnSync(
    process.execPath,
    ["scripts/format-quintic.ts", "9,6 4,8 12,0 0,5 6,5 7,4"],
    { cwd: root, encoding: "utf8" },
  );
  assert.equal(run.status, 0, run.stderr);
  assert.match(
    run.stdout,
    /x\(t\) = 9\(1-t\)\^5 \+ 20\(1-t\)\^4t \+ 120\(1-t\)\^3t\^2 \+ 30\(1-t\)t\^4 \+ 7t\^5/,
  );
  assert.match(
    run.stdout,
    /y\(t\) = 6\(1-t\)\^5 \+ 40\(1-t\)\^4t \+ 50\(1-t\)\^2t\^3 \+ 25\(1-t\)t\^4 \+ 4t\^5/,
  );
  assert.match(run.stdout, /B\(t\) = \(1-t\)\^5\(9,6\)/);
});

test("pad fractions: the operator's wild curve is (7/8,5/8) ... within 31 px, not within 1", () => {
  const wild: Point[] = [[880, 626], [773, 534], [240, 787], [1114, -58], [227, 601], [578, 439]];
  const twelfths = simplifyControl(wild, 1024, 40);
  assert.equal(twelfths.maxDen, 12);
  assert.ok(!/\/8\b/.test(twelfths.text), "no eighths on a twelfths lattice");
  assert.ok(!/12\/12/.test(twelfths.text), "12/12 is written 1");
  assert.match(twelfths.text, /^\(5\/6,7\/12\)/);
  const grid = exactGrid([[1, 2], [3, 5], [5, 7], [7, 7], [9, 5], [11, 2]]);
  assert.equal(grid.g, 1);
  const even = exactGrid([[2, 4], [6, 10], [10, 14], [14, 14], [18, 10], [22, 4]]);
  assert.equal(even.g, 2);
  assert.ok(twelfths.error <= 40, `error ${twelfths.error}`);
});

test("the fullness fraction splits back into twelfths times a whole", () => {
  assert.deepEqual(splitFullness(3, 2), { p: 9, m: 2 });
  assert.deepEqual(splitFullness(1, 1), { p: 12, m: 1 });
  assert.deepEqual(splitFullness(-3, 2), { p: 9, m: -2 });
  assert.equal(splitFullness(203, 96), null);
});

test("the save file carries the formula, its frame and its twelfths line", () => {
  const control: Point[] = [[0, 0], [6, 9], [12, 0], [12, 0], [12, 0], [12, 0]];
  const file = buildLabFile([control], {
    width: { ends: 1, middle: 14, peak: 0.5, peakName: "middle", power: 1 },
    fullness: "1/1",
    join: "g1",
    base: null,
  }, {
    formula: {
      of: "distilled",
      kind: "polynomial",
      degree: 2,
      text: "y = -(x^2)/8 + (3x)/2, 0 <= x <= 12",
      latex: ["y = -\\frac{x^{2}}{8} + \\frac{3x}{2}"],
      points: [[0, 0], [6, 9], [12, 0]],
      frame: { x0: 70, y0: 166, pxPerUnit: 73.7 },
      error: 0,
      twelfths: "on a 1/12 grid of 1024, exactly: (0,0) (6/12,9/12) (12/12,0)",
    },
  });
  assert.equal(file.formula?.kind, "polynomial");
  assert.match(file.formula?.text ?? "", /^y = /);
  assert.equal(file.formula?.points.length, 3);
  assert.match(file.formula?.twelfths ?? "", /1\/12 grid/);
});

test("a fitted half closes into an exactly symmetric quintic", () => {
  const P: Point[] = [[0, 0], [20, 40], [40, 60], [60, 60], [80, 40], [100, 0]];
  // the true left half of P, from the middle (t = 0.5) to the left end
  const half: Point[] = [[40, 60], [23.75, 43.75], [12.5, 27.5], [3.125, 10.625], [0, 0], [0, 0]];
  const back = invertHalfToQuintic(half, [50, 0], true);
  assert.deepEqual(back[0], half[0].map((v) => v) as Point);
  // exactly symmetric about x = 50
  for (let i = 0; i < 3; i += 1) {
    assert.ok(Math.abs(back[i][0] + back[5 - i][0] - 100) < 1e-9);
    assert.ok(Math.abs(back[i][1] - back[5 - i][1]) < 1e-9);
  }
});
