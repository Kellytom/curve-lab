#!/usr/bin/env node
/**
 * When is a mirrored septic exactly two quintics? Measured, with the condition
 * stated in one line and then checked by splitting the curve.
 *
 *     node scripts/mirror-two-quintics.ts
 *
 * Setting. Work about the mirror point, with s = 2t - 1 so the mirror is at
 * s = 0. A mirrored curve has one coordinate odd in s and the other even:
 *
 *     x(s) = s * X(s^2),   X a cubic in u = s^2   (powers s, s^3, s^5, s^7)
 *     y(s) =      Y(s^2),  Y a cubic in u = s^2   (powers 1, s^2, s^4, s^6)
 *
 * The halves are s < 0 and s > 0. So the left half, read as a polynomial in its
 * own parameter, has the same powers, and it is a quintic at most when the
 *
 *     s^7 coefficient of x and the s^6 coefficient of y are both zero.
 *
 * That is the condition. What the script does below is build both cases, split
 * at the mirror point, and print the two top coefficients of the half.
 */

import {
  bernsteinFromPower,
  bernsteinAt,
  expandCentred,
  paritySplit,
  pascalRow,
  powerFromBernstein,
  splitBezier,
  type Point,
} from "./lib/degree-n.ts";

const line = (title: string) => console.log(`\n${title}\n${"-".repeat(title.length)}`);
const round = (value: number) => +value.toFixed(6);

/** A mirrored curve from its two u-polynomials: x = s*X(u), y = Y(u). */
function mirroredControl(xu: number[], yu: number[]): Point[] {
  // x has the odd powers of s: s, s^3, s^5, s^7 -> coefficients at 1,3,5,7
  const x: number[] = Array.from({ length: 2 * xu.length }, () => 0);
  xu.forEach((c, k) => {
    x[2 * k + 1] = c;
  });
  // y has the even powers: 1, s^2, s^4, s^6 -> coefficients at 0,2,4,6
  const y: number[] = Array.from({ length: 2 * yu.length }, () => 0);
  yu.forEach((c, k) => {
    y[2 * k] = c;
  });
  const px = expandCentred(x).map((c) => [c, 0] as Point);
  const py = expandCentred(y).map((c) => [0, c] as Point);
  const tx = px.map((p) => p[0]);
  const ty = py.map((p) => p[1]);
  return bernsteinFromPower(tx.map((c, k) => [c, ty[k]] as Point));
}

function topCoefficients(control: Point[]): { x: number[]; y: number[]; degreeX: number; degreeY: number } {
  const [left] = splitBezier(control, 0.5);
  const power = powerFromBernstein(left);
  const x = power.map((p) => round(p[0]));
  const y = power.map((p) => round(p[1]));
  const top = (row: number[]) => {
    for (let k = row.length - 1; k >= 1; k -= 1) if (Math.abs(row[k]) > 1e-9) return k;
    return 0;
  };
  return { x, y, degreeX: top(x), degreeY: top(y) };
}

line("1. A general mirrored septic (every knob used)");
const general = mirroredControl([70, -140, 95, 12], [-4, 35, -66, 30]);
const g = topCoefficients(general);
console.log(`  left half, degree ${g.degreeX} in x and ${g.degreeY} in y`);
console.log(`  x coefficients 0..7: [${g.x.join(", ")}]`);
console.log(`  the s^7 term of x and the s^6 term of y are NOT zero, so a half is degree 7`);
console.log(`  -> two quintics cannot equal it`);

line("2. A mirrored septic with those two terms removed");
const special = mirroredControl([70, -140, 95, 0], [-4, 35, -66, 0]);
const s2 = topCoefficients(special);
console.log(`  left half, degree ${s2.degreeX} in x and ${s2.degreeY} in y`);
console.log(`  x coefficients 0..7: [${s2.x.join(", ")}]`);
console.log(`  so the half is exactly a quintic, and the mirrored half is its reflection`);

line("3. Check it as a curve, not just as coefficients");
const [leftHalf, rightHalf] = splitBezier(special, 0.5);
const halfPower = powerFromBernstein(leftHalf);
const truncated = halfPower.slice(0, 6); // drop t^6 and t^7 of the half's own parameter
let worst = 0;
for (let i = 0; i <= 40; i += 1) {
  const u = i / 40;
  const exact = bernsteinAt(leftHalf, u);
  let qx = 0;
  let qy = 0;
  for (let k = 5; k >= 0; k -= 1) {
    qx = qx * u + truncated[k][0];
    qy = qy * u + truncated[k][1];
  }
  worst = Math.max(worst, Math.abs(exact[0] - qx), Math.abs(exact[1] - qy));
}
console.log(`  max |half - its own quintic| over 41 samples: ${worst.toExponential(2)}`);
console.log(`  the other half is the same quintic reflected, so the whole curve is two quintics`);

line("4. How much freedom is left, per degree");
const oddPowers = (n: number) => Array.from({ length: (n + 1) / 2 }, (_, k) => 2 * k + 1);
const evenPowers = (n: number) => Array.from({ length: (n + 1) / 2 }, (_, k) => 2 * k);
const conditions = (n: number, target: number) =>
  oddPowers(n).filter((power) => power > target).length +
  evenPowers(n).filter((power) => power > target - 1).length;

console.log(`  a mirrored curve of degree n has n+1 free numbers (one control half).`);
console.log(`  reaching target degree d needs the powers above it gone: x above d, y above d-1.`);
for (const target of [5, 3]) {
  console.log(`  to two ${target === 5 ? "quintics" : "cubics"}:`);
  for (const n of [5, 7, 9, 11]) {
    const knobs = n + 1;
    const need = conditions(n, target);
    console.log(`    n=${String(n).padStart(2)}: ${String(knobs).padStart(2)} knobs, ${need} conditions, ${knobs - need} free`);
  }
}
console.log(`  the count never changes with n: it is a fixed lower-degree curve plus its mirror.`);

line("5. Sanity: the general case really is symmetric about the mirror point");
const control = mirroredControl([70, -140, 95, 12], [-4, 35, -66, 30]);
let symmetry = 0;
for (let i = 0; i <= 40; i += 1) {
  const t = i / 40;
  const a = bernsteinAt(control, t);
  const b = bernsteinAt(control, 1 - t);
  symmetry = Math.max(symmetry, Math.abs(a[0] + b[0]), Math.abs(a[1] - b[1]));
}
console.log(`  max |x(t) + x(1-t)| and |y(t) - y(1-t)|: ${symmetry.toExponential(2)}`);
