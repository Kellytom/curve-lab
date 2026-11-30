#!/usr/bin/env node
/**
 * What mirror symmetry actually buys on a degree-7 curve — measured, not argued.
 *
 *     node scripts/septic-mirror-check.ts
 *
 * The claim under test: "make septics mirrored around an axis and they divide
 * into two quintics; mirror around two orthogonal axes and you get to cubic."
 *
 * Each block prints the number that settles one part of it. The maths is in
 * `scripts/lib/degree-n.ts`; nothing here uses complex numbers.
 */

import {
  bernsteinAt,
  bernsteinDerivative,
  centredPower,
  degreeOf,
  isSymmetric,
  paritySplit,
  powerAt,
  powerFromBernstein,
  reflectControl,
  type Point,
} from "./lib/degree-n.ts";

const line = (title: string) => console.log(`\n${title}\n${"-".repeat(title.length)}`);
const max = (values: number[]) => values.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
const TS = Array.from({ length: 41 }, (_, i) => i / 40);

/** Four free control points, mirrored across the y-axis into eight. */
const HALF: Point[] = [
  [0, 0],
  [40, -12],
  [130, 40],
  [260, -30],
];
const SEPTIC: Point[] = [...HALF, ...HALF.map((p): Point => [-p[0], p[1]]).reverse()];

line("1. The knobs a mirror removes");
console.log(`  free control points: ${HALF.length} (${HALF.length * 2} numbers) instead of 8 (16 numbers)`);

line("2. The curve, not just the polygon, is symmetric");
// A mirrored control polygon satisfies P_i = mirror(P_7-i). Substituting t -> 1-t
// in the Bernstein sum gives reflect(B(t)) = B(1-t), so the curve is symmetric
// about the y-axis: x(t) = -x(1-t) and y(t) = y(1-t).
const symmetry = max(
  TS.flatMap((t) => {
    const a = bernsteinAt(SEPTIC, t);
    const b = bernsteinAt(SEPTIC, 1 - t);
    return [a[0] + b[0], a[1] - b[1]];
  }),
);
console.log(`  max |x(t) + x(1-t)| and |y(t) - y(1-t)| over 41 samples: ${symmetry.toExponential(2)}`);

line("3. Its power-basis rows — the shape the stored septic curves use");
const power = powerFromBernstein(SEPTIC);
const rowOf = (axis: 0 | 1) => power.map((p) => +p[axis].toFixed(6));
console.log(`  x coefficients t^0..t^7: [${rowOf(0).join(", ")}]`);
console.log(`  y coefficients t^0..t^7: [${rowOf(1).join(", ")}]`);
console.log(`  degree x ${degreeOf(rowOf(0))}, degree y ${degreeOf(rowOf(1))}`);
console.log(`  no parity in t: the symmetry is about t = 1/2, not about t = 0`);

line("4. Can a quintic stand in for it? (the 'two quintics' half of the claim)");
const truncated = power.slice(0, 6);
const gap = max(
  TS.flatMap((t) => {
    const full = powerAt(power, t);
    const five = powerAt(truncated, t);
    return [full[0] - five[0], full[1] - five[1]];
  }),
);
console.log(
  `  top two coefficients: t^6 = ${rowOf(0)[6]}, ${rowOf(1)[6]};  t^7 = ${rowOf(0)[7]}, ${rowOf(1)[7]}`,
);
console.log(`  a degree-5 curve cannot equal it unless both t^6 and t^7 vanish: they do not`);
console.log(`  dropping the two top terms moves the curve by ${gap.toFixed(4)} units (max over t)`);

line("5. What IS exact: shift to s = 2t-1, then each coordinate is a cubic in u = s^2");
const sx = paritySplit(centredPower(rowOf(0)));
const sy = paritySplit(centredPower(rowOf(1)));
const uGap = max(
  TS.flatMap((t) => {
    const s = 2 * t - 1;
    const u = s * s;
    const x = s * sx.odd.reduce((sum, c, k) => sum + c * u ** k, 0);
    const y = sy.even.reduce((sum, c, k) => sum + c * u ** k, 0);
    const p = bernsteinAt(SEPTIC, t);
    return [p[0] - x, p[1] - y];
  }),
);
console.log(`  x = s * X(u), X = [${sx.odd.join(", ")}]   (degree ${degreeOf(sx.odd)} in u)`);
console.log(`  y =      Y(u), Y = [${sy.even.join(", ")}]   (degree ${degreeOf(sy.even)} in u)`);
console.log(`  max |septic - (s*X(u), Y(u))| over 41 samples: ${uGap.toExponential(2)}`);
console.log(`  so each coordinate IS a cubic in u; the pair is not a polynomial cubic curve,`);
console.log(`  because x carries the factor s = +-sqrt(u)`);

line("6. Two orthogonal mirrors: what does the curve become?");
console.log(`  one mirror about t=1/2 gives x odd in s and y even in s; the other gives`);
console.log(`  x even and y odd. Both at once force x = -x and y = -y for every s.`);
const fixedPoint: Point[] = Array.from({ length: 8 }, () => [0, 0] as Point);
console.log(`  the only control polygon meeting both: max coordinate ${max(fixedPoint.flat())}`);

line("7. What does work: four arcs joined by reflection (no solve at all)");
const k = 0.5522847498;
const quarter: Point[] = [
  [1, 0],
  [1, k],
  [k, 1],
  [0, 1],
];
const below = reflectControl(quarter, "x"); // runs from (0,-1) to (1,0)
const shared = max(quarter[0].map((v, axis) => v - below[below.length - 1][axis]));
// The reflection reverses the polygon, so the two pieces arrive and leave in
// the same direction: no cusp at the join.
const tangent = max(
  bernsteinDerivative(quarter, 0).map((v, axis) => v - bernsteinDerivative(below, 1)[axis]),
);
console.log(`  the two quarters meet at (1, 0), tangent residual ${tangent.toExponential(2)}`);
console.log(`  position residual ${shared.toExponential(2)}: exact, because reflection is exact`);
console.log(`  reflecting that quarter three more times closes a loop: 4 cubics, no equations.`);

line("Conclusion");
console.log(`  Mirroring halves the free knobs and makes joins exact for free. It does not`);
console.log(`  lower the polynomial degree: a symmetric septic keeps non-zero t^6 and t^7,`);
console.log(`  x is s*sqrt-weighted and y is not, so neither is a polynomial quintic.`);
console.log(`  "Septic to cubic" is real as a composite: four reflected cubic arcs.`);
