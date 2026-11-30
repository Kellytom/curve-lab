import assert from "node:assert/strict";
import { test } from "node:test";

import {
  bernsteinAt,
  bernsteinDerivative,
  bernsteinFromPower,
  centredPower,
  expandCentred,
  splitBezier,
  degreeOf,
  isSymmetric,
  paritySplit,
  pascalRow,
  powerAt,
  powerFromBernstein,
  reflectControl,
  type Point,
} from "../../scripts/lib/degree-n.ts";
import { quinticAt, quinticDerivative } from "../../scripts/lib/quintic-geometry.ts";

const QUINTIC: Point[] = [
  [0, 0],
  [18, -30],
  [57, 44],
  [67.8, -35.7],
  [-27.36, 12.96],
  [625, 625],
];

const SEPTIC: Point[] = [
  [0, 0],
  [40, -12],
  [130, 40],
  [260, -30],
  [380, 60],
  [500, -20],
  [570, 30],
  [625, 625],
];

const TS = Array.from({ length: 21 }, (_, i) => i / 20);

test("pascalRow gives the binomial rows the lab hard-codes", () => {
  assert.deepEqual(pascalRow(5), [1, 5, 10, 10, 5, 1]);
  assert.deepEqual(pascalRow(7), [1, 7, 21, 35, 35, 21, 7, 1]);
  // The rows the lab writes by hand inside derivative() and secondDerivative().
  assert.deepEqual(pascalRow(4), [1, 4, 6, 4, 1]);
  assert.deepEqual(pascalRow(3), [1, 3, 3, 1]);
});

test("at degree 5 the general evaluator is the quintic evaluator", () => {
  for (const t of TS) {
    const a = bernsteinAt(QUINTIC, t);
    const b = quinticAt(QUINTIC, t);
    assert.ok(Math.abs(a[0] - b[0]) < 1e-12 && Math.abs(a[1] - b[1]) < 1e-12, `t=${t}`);
  }
});

test("at degree 5 the general derivative is the quintic derivative", () => {
  for (const t of TS) {
    const a = bernsteinDerivative(QUINTIC, t);
    const b = quinticDerivative(QUINTIC, t);
    assert.ok(Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9, `t=${t}`);
  }
});

test("Bernstein and power basis convert both ways at degree 7", () => {
  const power = powerFromBernstein(SEPTIC);
  assert.equal(power.length, 8);
  const back = bernsteinFromPower(power);
  SEPTIC.forEach((p, i) => {
    assert.ok(Math.abs(p[0] - back[i][0]) < 1e-9 && Math.abs(p[1] - back[i][1]) < 1e-9, `point ${i}`);
  });
});

test("evaluating either basis gives the same point", () => {
  const power = powerFromBernstein(SEPTIC);
  for (const t of TS) {
    const a = bernsteinAt(SEPTIC, t);
    const b = powerAt(power, t);
    assert.ok(Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9, `t=${t}`);
  }
});

test("paritySplit: an even row is a cubic in u = t^2, an odd row is t times a cubic", () => {
  const terms = [3, 0, -2, 0, 5, 0, 1.5, 0]; // even powers only
  const { even, odd } = paritySplit(terms);
  assert.deepEqual(even, [3, -2, 5, 1.5]);
  assert.ok(odd.every((value) => value === 0));
  for (const t of TS) {
    const direct = terms.reduce((sum, c, k) => sum + c * t ** k, 0);
    const reduced = even.reduce((sum, c, k) => sum + c * (t * t) ** k, 0);
    assert.ok(Math.abs(direct - reduced) < 1e-12, `t=${t}`);
  }
});

test("centredPower expands the same polynomial about s = 2t - 1", () => {
  const terms = [1, -2, 3, 0.5, -4, 2, 7, -1];
  const centred = centredPower(terms);
  for (const t of TS) {
    const s = 2 * t - 1;
    const inT = terms.reduce((sum, c, k) => sum + c * t ** k, 0);
    const inS = centred.reduce((sum, c, k) => sum + c * s ** k, 0);
    assert.ok(Math.abs(inT - inS) < 1e-9, `t=${t}`);
  }
});

test("degreeOf finds the top term and ignores a zero row", () => {
  assert.equal(degreeOf([0, 0, 0, 2, 0]), 3);
  assert.equal(degreeOf([0, 0, 0, 0]), 0);
});

test("a mirrored control polygon is its own reflection", () => {
  const half: Point[] = [
    [0, 0],
    [40, -12],
    [130, 40],
    [260, -30],
  ];
  const mirrored = half.map((p): Point => [-p[0], p[1]]).reverse();
  const septic: Point[] = [...half, ...mirrored];
  assert.ok(isSymmetric(septic, "y"));
  assert.equal(reflectControl(septic, "y").length, 8);
  // one moved point breaks it
  const broken = septic.map((p): Point => [p[0], p[1]]);
  broken[3] = [broken[3][0] + 1, broken[3][1]];
  assert.ok(!isSymmetric(broken, "y"));
});

test("centredPower and expandCentred are inverses", () => {
  const terms = [2, -3, 5, 1, -7, 4, 6, -2];
  const back = expandCentred(centredPower(terms));
  terms.forEach((value, k) => assert.ok(Math.abs(value - back[k]) < 1e-9, `coefficient ${k}`));
});

test("splitBezier keeps the curve: both halves trace the original", () => {
  const control: Point[] = [
    [0, 0],
    [40, -12],
    [130, 40],
    [260, -30],
    [380, 60],
    [500, -20],
    [570, 30],
    [625, 625],
  ];
  const [left, right] = splitBezier(control, 0.5);
  assert.equal(left.length, 8);
  for (let i = 0; i <= 20; i += 1) {
    const u = i / 20;
    const whole = bernsteinAt(control, u / 2);
    const half = bernsteinAt(left, u);
    assert.ok(Math.abs(whole[0] - half[0]) < 1e-9 && Math.abs(whole[1] - half[1]) < 1e-9, `u=${u}`);
    const wholeR = bernsteinAt(control, 0.5 + u / 2);
    const halfR = bernsteinAt(right, u);
    assert.ok(Math.abs(wholeR[0] - halfR[0]) < 1e-9 && Math.abs(wholeR[1] - halfR[1]) < 1e-9, `right u=${u}`);
  }
});
