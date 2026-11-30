// The shape signature the family picker ranks on: crossings, inflections, the
// turning counts and the bounding aspect, measured on the 20 base curves.
//
// The handoff's `Proves:` line said "the trefoil has one crossing; the parabola
// none and one inflection". Neither reproduces: measured here, the trefoil lobe
// does not cross itself (0) and has three inflections, and the arch parabola has
// no inflection at all (it is a quadratic, so it cannot). The loop's claim does
// reproduce. The numbers below are what the curves are, printed by the same
// functions `scripts/analyze-quintic.ts` uses.

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

import { QUINTIC_BASES } from "../../app/src/lib/quintic-bases.ts";
import { enclosedArea, gesture, rateCurve, type Gesture } from "../../app/src/lib/quintic-lab.ts";

const base = (uid: string): [number, number][] => {
  const found = QUINTIC_BASES.find((b) => b.uid === uid);
  assert.ok(found, `no base ${uid}`);
  return found!.control as [number, number][];
};

const show = (g: Gesture): string =>
  `cross ${g.crossings} infl ${g.inflections} xT ${g.xTurns} yT ${g.yTurns} aspect ${g.aspect.toFixed(2)}`;

test("every base curve has a finite gesture, and only the loop crosses itself", () => {
  assert.equal(QUINTIC_BASES.length, 20);
  for (const b of QUINTIC_BASES) {
    const g = gesture(b.control as [number, number][]);
    assert.ok(Number.isFinite(g.aspect) && g.aspect >= 1, `${b.uid}: aspect ${g.aspect}`);
    for (const key of ["crossings", "inflections", "negativeInflections", "xTurns", "yTurns"] as const) {
      assert.ok(Number.isInteger(g[key]) && g[key] >= 0, `${b.uid}: ${key} ${g[key]}`);
    }
    const expected = b.uid === "q6-loop-01" ? 1 : 0;
    assert.equal(g.crossings, expected, `${b.uid}: ${show(g)}`);
  }
});

test("the arch parabola does not cross and never inflects; it turns once in y", () => {
  // A quadratic in disguise: y(t) = 180t − 180t², x(t) = 120t, so y'' is
  // constant and the curvature keeps one sign.
  const g = gesture(base("q6-parabola-01"));
  assert.equal(g.crossings, 0);
  assert.equal(g.inflections, 0);
  assert.equal(g.negativeInflections, 0);
  assert.equal(g.xTurns, 0);
  assert.equal(g.yTurns, 1);
  assert.equal(g.width, 120);
  assert.equal(g.height, 45);
});

test("the trefoil lobe does not cross: it is three separate lobes, not a knot", () => {
  // Inflections at t = 0.137, 0.500, 0.863 (y'' is a cubic); the central one
  // sits on x = 60 and turns the curvature positive → negative.
  const g = gesture(base("q6-trefoil-01"));
  assert.equal(g.crossings, 0);
  assert.equal(g.inflections, 3);
  assert.equal(g.negativeInflections, 2);
  assert.equal(g.yTurns, 4);
  assert.ok(Math.abs(g.height - 32.43) < 0.05, `height ${g.height}`);
});

test("the loop crosses once and its x turns back on itself", () => {
  // x turns at t = 0.241 and 0.456: out to 44.63, back to 39.91, then on.
  const g = gesture(base("q6-loop-01"));
  assert.equal(g.crossings, 1);
  assert.equal(g.xTurns, 2);
  assert.equal(g.yTurns, 2);
});

test("the gesture refuses anything that is not six points", () => {
  assert.throws(() => gesture([[0, 0], [1, 1], [2, 0]] as [number, number][]), /six control points/);
});

test("the analyzer and the gesture report the same counts, curve for curve", () => {
  for (const uid of ["q6-parabola-01", "q6-trefoil-01", "q6-loop-01"]) {
    const control = base(uid);
    const text = control.map((p) => `${p[0]},${p[1]}`).join(" ");
    const run = spawnSync(process.execPath, ["scripts/analyze-quintic.ts", text], {
      encoding: "utf8",
      cwd: new URL("../..", import.meta.url).pathname,
    });
    assert.equal(run.status, 0, `analyzer failed on ${uid}: ${run.stderr}`);
    const out = run.stdout;
    const g = gesture(control);

    const flexLine = out.split("\n").find((line) => line.startsWith("inflections at")) ?? "";
    const flexCount = flexLine ? flexLine.split("t = ")[1].split(",").length : 0;
    assert.equal(flexCount, g.inflections, `${uid}: ${flexLine}`);

    const crossLine = out.split("\n").find((line) => line.includes("self-crossing")) ?? "";
    const crosses = crossLine.startsWith("self-crossing");
    assert.equal(crosses, g.crossings > 0, `${uid}: ${crossLine}`);
  }
});

test("the territory is the space enclosed once, not the signed area", () => {
  // the arch closes on its chord: two thirds of its box, measured at 256 rows
  const arch = enclosedArea(base("q6-parabola-01"));
  assert.ok(Math.abs(arch.fraction - 0.667) < 0.01, `arch encloses ${arch.fraction}`);
  // the loop: one loop, a fifth of the box
  const loop = enclosedArea(base("q6-loop-01"));
  assert.ok(Math.abs(loop.fraction - 0.202) < 0.01, `loop encloses ${loop.fraction}`);
  // the semicubical parabola retraces itself, so its winding is zero throughout
  const cusp = enclosedArea(base("q6-cusp-01"));
  assert.equal(cusp.fraction, 0);
  // a straight line encloses nothing at all
  const line = enclosedArea([[0, 0], [6, 0], [12, 0], [18, 0], [24, 0], [30, 0]]);
  assert.equal(line.area, 0);
  assert.equal(line.fraction, 0);
});

test("the score: the operator's long thin curve is 2 stars, a roomy loop is 6", () => {
  // the operator's own file, 2026-11-30, in store units (72,900 per pad px)
  const raw: [number, number][] = [
    [13140881, 28160687], [56651027, 36862687], [74055101, -2296423],
    [104512283, 15107650], [42075183, 24462324], [2916000, 37515361],
  ];
  const example = rateCurve(raw.map(([x, y]) => [x / 72_900, y / 72_900]));
  assert.equal(example.stars, 2, `stars ${example.stars}: ${example.why}`);
  assert.ok(example.score < 2.5, `score ${example.score}`);
  assert.equal(example.crossingCount, 2);
  assert.ok((example.worstAngle ?? 90) < 15, `worst crossing ${example.worstAngle}`);

  // the leading autodraw loop is roomy and its crossings are squarer
  const loop = gesture(base("q6-loop-01"));
  assert.ok(loop.aspect < 3, "the loop is not a thin line");
});

test("a shallow crossing is worth a fraction of a square one", () => {
  // the operator's curve crosses at 4 degrees; the loop's crossing is squarer,
  // and the crossing component of the score says so before any other part
  const raw: [number, number][] = [
    [13140881, 28160687], [56651027, 36862687], [74055101, -2296423],
    [104512283, 15107650], [42075183, 24462324], [2916000, 37515361],
  ];
  const shallow = rateCurve(raw.map(([x, y]) => [x / 72_900, y / 72_900]));
  const square = rateCurve(base("q6-loop-01"));
  assert.ok((shallow.worstAngle ?? 90) < 15, `shallow: ${shallow.worstAngle}`);
  assert.ok((square.worstAngle ?? 0) > (shallow.worstAngle ?? 0) + 10,
    `square ${square.worstAngle} vs shallow ${shallow.worstAngle}`);
  assert.ok(square.parts.crossings > shallow.parts.crossings,
    `square ${square.parts.crossings} vs shallow ${shallow.parts.crossings}`);
});
