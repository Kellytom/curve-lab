// The Riemann–Siegel spiral on /zeta-spiral/, guarded.
//
// The operator, 2026-12-08: "make a page for Riemann–Siegel spiral from 0 to 14.134725
// 21.022040, and use rational fractions to show the method to make the curve, not sin cos".
//
// What these tests protect: the clock's turning speed changes sign at 2π (the S), every
// station is a rational unit point, the rational turn is close to the true turn, and the
// two marked heights are the first two zeros.

import test from "node:test";
import assert from "node:assert/strict";
import {
  ZERO_HEIGHTS,
  rationalSpiral,
  rationalTurn,
  riemannSiegelZ,
  rsTheta,
  turnVector,
} from "../../app/src/lib/zeta-spiral.ts";

const near = (a: number, b: number, tol = 1e-12): void =>
  assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

test("theta starts at −π/8 and turns fastest at 2π", () => {
  near(rsTheta(0), -Math.PI / 8);
  // the turning speed is (1/2)ln(t/2π): zero at 2π, so theta has its minimum there
  const at = 2 * Math.PI;
  assert.ok(rsTheta(at) < rsTheta(at - 0.1));
  assert.ok(rsTheta(at) < rsTheta(at + 0.1));
  // and the sign of the speed changes across 2π
  assert.ok(rsTheta(at - 0.1) - rsTheta(at - 0.2) < 0);
  assert.ok(rsTheta(at + 0.2) - rsTheta(at + 0.1) > 0);
});

test("a rational turn is a p-triple unit vector and lands close to the asked angle", () => {
  for (const deg of [-74.5, -39.7, -11.7, 6.7, 30, 45, 72.3]) {
    const d = (deg * Math.PI) / 180;
    const r = rationalTurn(d, 64);
    const v = turnVector(r.p, r.q);
    near(Math.hypot(v[0], v[1]), 1);
    // the done angle is within a degree of the ask, and the error is reported
    assert.ok(r.error * (180 / Math.PI) < 1, `angle ${deg}: error ${r.error}`);
    assert.ok(Math.abs(r.got - d) < r.error + 1e-12);
  }
});

test("every station of the spiral is a rational unit point", () => {
  const s = rationalSpiral(0, ZERO_HEIGHTS[1], 24, 64);
  assert.equal(s.points.length, 25);
  for (const [x, y] of s.points) near(Math.hypot(x, y), 1);
  // the chain follows the clock: the turn per step is the true turn, within the printed error
  for (const t of s.turns) assert.ok(t.errorDegrees < 1, `t ${t.t0}: ${t.errorDegrees}`);
  assert.ok(s.endMiss < 0.01, `end miss ${s.endMiss}`);
});

test("the two marked heights are the first two zeros", () => {
  assert.equal(ZERO_HEIGHTS[0], 14.134725);
  assert.equal(ZERO_HEIGHTS[1], 21.02204);
  // the clock's angle at each is what the page prints
  near((rsTheta(14.134725) * 180) / Math.PI, -99.1, 0.1);
  near((rsTheta(21.02204) * 180) / Math.PI, 102.6, 0.1);
});

test("Z(t) is the S: it starts at zeta(1/2) and crosses at both zeros", () => {
  // the curve the operator means by "the S curve"
  near(riemannSiegelZ(0), -1.4603545088095868, 1e-12);
  for (const t of ZERO_HEIGHTS) {
    // the partial sum plus the first correction lands on the zero to about 0.006
    assert.ok(Math.abs(riemannSiegelZ(t)) < 0.02, `Z(${t}) = ${riemannSiegelZ(t)}`);
  }
  // and it is the wave, not a constant: it is positive between the two zeros' peak
  assert.ok(riemannSiegelZ(18) > 1.5, `Z(18) = ${riemannSiegelZ(18)}`);
  assert.ok(riemannSiegelZ(10) < -1, `Z(10) = ${riemannSiegelZ(10)}`);
});
