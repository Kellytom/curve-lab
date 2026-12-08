// The Chebyshev joins on /chebyshev/, guarded.
//
// The operator, 2026-12-07: "make a new html page just for Chebyshev curves ... join
// them together with each other and other curves ... a cross ... two joined leg to
// leg ... a 45 degree turn". The durable note is state/CHEBYSHEV-int.md.
//
// What these tests protect: the leg is an integer vector (so a join is exact), the
// assemblies stay whole-numbered polynomials, the 45° turn is exact only with its √2,
// the one loop closes at an exact point, and the measured table still agrees with the
// counts already recorded in LTMemory-int.md (9, 15, 19 crossings).

import test from "node:test";
import assert from "node:assert/strict";
import {
  EXPAND45,
  FAMILY,
  angleText,
  armReach,
  chebCurve,
  chebPiece,
  chebRows,
  chebSpeedPair,
  chebU,
  crossArms,
  crossLegs,
  eightArms,
  endFrame,
  ends,
  eye,
  family,
  joinAngle,
  joinData,
  joinTwo,
  legSpeedSquared,
  legs,
  RULES,
  ruleCurve,
  phFromSpeeds,
  selfChain,
  turnDir,
} from "../../app/src/lib/chebyshev-joins.ts";
import { polyAtD } from "../../app/src/lib/exp-family.ts";

const near = (got: number, want: number, tol = 1e-9) =>
  assert.ok(Math.abs(got - want) <= tol, `${got} is not ${want} (tol ${tol})`);

test("the Chebyshev rows are the known whole-number polynomials", () => {
  assert.deepEqual(chebRows(1), [0, 1]);
  assert.deepEqual(chebRows(4), [1, 0, -8, 0, 8]);
  assert.deepEqual(chebRows(7), [0, -7, 0, 56, 0, -112, 0, 64]);
  assert.deepEqual(chebRows(8), [1, 0, -32, 0, 160, 0, -256, 0, 128]);
});

test("T_n(1) = 1 and T_n(-1) = (-1)^n, exactly", () => {
  for (let n = 0; n <= 8; n++) {
    const r = chebRows(n);
    assert.equal(polyAtD(r, 1), 1, `T${n}(1)`);
    assert.equal(polyAtD(r, -1), n % 2 === 0 ? 1 : -1, `T${n}(-1)`);
  }
});

test("the ends are square corners and the legs are whole-number vectors", () => {
  assert.deepEqual(ends(4, 7), { plus: [1, 1], minus: [1, -1] });
  assert.deepEqual(legs(4, 7).plus, { point: [1, 1], dir: [16, 49] });
  assert.deepEqual(legs(4, 7).minus, { point: [1, -1], dir: [-16, 49] });
  // an odd/even pair: both ends on the top side, tangent at the left end points down-right
  assert.deepEqual(legs(1, 2).minus, { point: [-1, 1], dir: [1, -4] });
  // every pair in the table really ends at (1, 1)
  for (const [a, b] of FAMILY) {
    assert.equal(polyAtD(chebRows(a), 1), 1);
    assert.equal(polyAtD(chebRows(b), 1), 1);
  }
});

test("the angle between two legs is measured from the integer vectors", () => {
  near(joinAngle(legs(4, 7).plus.dir, legs(4, 7).minus.dir), 36.16, 0.01);
  near(joinAngle(legs(1, 2).plus.dir, legs(2, 3).plus.dir), 9.93, 0.01);
  assert.equal(joinAngle([1, 0], [0, 1]), 90);
  assert.equal(angleText(28.07), "28.1°");
});

test("the cross of four: every arm has a leg at the centre, and the legs are 90° apart", () => {
  const arms = crossArms(4, 7);
  assert.equal(arms.length, 4);
  for (const arm of arms) {
    assert.equal(polyAtD(arm.x, 1), 0);
    assert.equal(polyAtD(arm.y, 1), 0);
  }
  const d = crossLegs(4, 7);
  assert.deepEqual(d, [[16, 49], [-49, 16], [-16, -49], [49, -16]]);
  for (let i = 0; i < 4; i++) {
    assert.equal(joinAngle(d[i], d[(i + 1) % 4]), 90);
  }
});

test("the eye of two shares both leg points and its two corners agree", () => {
  const e = eye(1, 2);
  assert.ok(e);
  assert.equal(e!.pieces.length, 2);
  for (const p of e!.pieces) {
    // both pieces run from one leg point to the other: the chord is the x axis
    const atMinus = [polyAtD(p.x, -1), polyAtD(p.y, -1)];
    const atPlus = [polyAtD(p.x, 1), polyAtD(p.y, 1)];
    assert.ok(
      (atMinus[1] === 0 && atPlus[1] === 0) &&
        Math.abs(Math.abs(atMinus[0]) - 1) < 1e-12 &&
        Math.abs(Math.abs(atPlus[0]) - 1) < 1e-12,
      `ends ${atMinus} and ${atPlus} are not the two leg points`,
    );
  }
  near(e!.joins[0].angle, 28.07, 0.01);
  near(e!.joins[1].angle, 28.07, 0.01);
  // same parity: no chord to stand on
  assert.equal(eye(2, 4), null);
  assert.equal(eye(3, 5), null);
});

test("the 45° turn is exact, turns 45°, and enlarges by √2", () => {
  const det = EXPAND45[0] * EXPAND45[3] - EXPAND45[1] * EXPAND45[2];
  assert.equal(det, 2); // the square of the scale, so the scale is √2
  assert.deepEqual(turnDir(EXPAND45, [1, 0]), [1, 1]);
  assert.equal(joinAngle(turnDir(EXPAND45, [1, 0]), [1, 0]), 45);
  // twice is 2 × the quarter turn
  assert.deepEqual(turnDir(EXPAND45, turnDir(EXPAND45, [1, 0])), [0, 2]);
});

test("eight arms at 45° alternate ×1 and ×√2", () => {
  assert.equal(eightArms(4, 7).length, 8);
  near(armReach(4, 7, false), 2);
  near(armReach(4, 7, true), 2 * Math.SQRT2);
});

test("every assembled piece is still a whole-number polynomial", () => {
  const pieces = [
    ...crossArms(4, 7),
    ...crossArms(1, 2),
    ...eightArms(4, 7),
    ...eye(1, 2)!.pieces,
  ];
  for (const p of pieces) {
    for (const v of [...p.x, ...p.y]) assert.ok(Number.isInteger(v), `${p.name}: ${v} is not whole`);
  }
});

test("the one loop of T2, T3 closes at (1/2, 0) exactly", () => {
  // 2x − 1 = 4t² − 3 and y = t·(4t² − 3): the shared factor vanishes at t = ±√3/2
  const x2 = chebRows(2).map((v) => 2 * v);
  x2[0] -= 1;
  assert.deepEqual(x2, [-3, 0, 4]);
  const y = chebRows(3);
  const tTimes = [0, ...x2]; // t·(2x − 1)
  assert.deepEqual(y, tTimes);
  // at t² = 3/4 the factor is zero, and x = 1/2 there
  const t = Math.sqrt(3) / 2;
  near(polyAtD(x2, t), 0, 1e-15);
  near(polyAtD(chebRows(2), t), 0.5, 1e-15);
});

test("the measured table still agrees with the record: 9, 15 and 19 crossings", () => {
  const rows = family();
  const find = (a: number, b: number) => rows.find((r) => r.a === a && r.b === b)!;
  assert.equal(find(4, 7).crossings, 9);
  assert.equal(find(4, 7).loops, 3);
  assert.equal(find(6, 7).crossings, 15);
  assert.equal(find(7, 8).crossings, 19);
  assert.equal(find(2, 3).crossings, 1);
  assert.equal(find(2, 3).loops, 1);
  // simplest first: the degrees never fall as the list is read
  const degrees = rows.map((r) => r.degree);
  assert.deepEqual(degrees, [...degrees].sort((x, y) => x - y));
  // the plain curve is the pair the module draws
  assert.deepEqual(chebCurve(2, 3).x, chebRows(2).map(String));
  assert.equal(chebPiece(2, 3).name, "T2, T3");
});

// ---- the smoothness of a join (G1, G2, G3) --------------------------------

test("the curvature at a leg is the closed form, and a genuine curve never has zero", () => {
  for (const [a, b] of FAMILY) {
    const want = (a * a * b * b * (b * b - a * a)) / (3 * Math.pow(a ** 4 + b ** 4, 1.5));
    const got = endFrame(a, b, true).kappa;
    assert.ok(Math.abs(got - want) < 1e-12, `T${a},${b}: ${got} is not ${want}`);
    // T1,T1 is the straight line y = x: κ = 0 is its definition, not an exception
    if (a !== b) assert.notEqual(got, 0, `T${a},${b} has zero curvature at its leg`);
  }
});

test("a mixed pair has the same signed curvature at both ends; a both-odd pair reverses it", () => {
  for (const [a, b] of [[1, 2], [2, 3], [3, 4], [4, 7], [6, 7]]) {
    assert.ok(Math.abs(endFrame(a, b, true).kappa - endFrame(a, b, false).kappa) < 1e-12, `T${a},${b}`);
    // the rate has the same size and the opposite sign
    assert.ok(Math.abs(endFrame(a, b, true).rate + endFrame(a, b, false).rate) < 1e-9, `T${a},${b} rate`);
  }
  const both = [[3, 5], [1, 3]];
  for (const [a, b] of both) {
    assert.ok(Math.abs(endFrame(a, b, true).kappa + endFrame(a, b, false).kappa) < 1e-12, `T${a},${b}`);
  }
});

test("a curve joined to itself is G2 and not G3; a different curve is G1", () => {
  const self = joinData(4, 7, 4, 7);
  assert.ok(Math.abs(self.angle - 36.17) < 0.01, `angle ${self.angle}`);
  assert.ok(Math.abs(self.dKappa) < 1e-12);
  assert.equal(self.verdict, "G2");
  assert.ok(Math.abs(self.dRate) > 1e-3, "the rate must jump, so the join is not G3");

  const other = joinData(1, 2, 2, 3);
  assert.ok(Math.abs(other.dKappa) > 1e-3, "two curves must not share a curvature by accident");
  assert.equal(other.verdict, "G1");
});

test("the both-odd self-join needs no rotation and reverses the curvature", () => {
  const j = joinData(3, 5, 3, 5);
  assert.ok(Math.abs(j.angle) < 1e-12, `angle ${j.angle}`);
  assert.equal(j.verdict, "G1");
  assert.ok(Math.abs(j.dKappa - 2 * j.arrive.kappa) < 1e-12);
});

test("the rotation takes the leaving leg onto the arriving leg", () => {
  for (const [a, b, c, d] of [[4, 7, 4, 7], [1, 2, 2, 3], [1, 2, 3, 4], [4, 7, 6, 7]]) {
    const j = joinData(a, b, c, d);
    const [u, v] = j.depart.dir;
    const r = [Math.cos(j.rotation) * u - Math.sin(j.rotation) * v, Math.sin(j.rotation) * u + Math.cos(j.rotation) * v];
    // parallel to the arriving leg, with the same length
    assert.ok(Math.abs(joinAngle([r[0], r[1]], j.arrive.dir)) < 1e-9, `T${a},${b}→T${c},${d}`);
    assert.ok(Math.abs(Math.hypot(r[0], r[1]) - Math.hypot(j.depart.dir[0], j.depart.dir[1])) < 1e-9);
  }
});

test("a chain of copies meets at every join", () => {
  const chain = selfChain(4, 7, 4);
  assert.equal(chain.pieces.length, 4);
  assert.equal(chain.joins.length, 4);
  // piece k starts at joins[k]; the next join is where piece k ends
  for (let k = 0; k < chain.pieces.length - 1; k++) {
    const pts = chain.pieces[k].points!;
    const end = pts[pts.length - 1];
    const next = chain.joins[k + 1];
    assert.ok(Math.hypot(end[0] - next[0], end[1] - next[1]) < 1e-9, `join ${k}`);
  }
});

test("the join figure keeps the two pieces and the shared point", () => {
  const j = joinTwo(4, 7, 4, 7, true);
  assert.equal(j.pieces.length, 2);
  assert.deepEqual(j.at, [0, 0]);
  // piece 0 is the curve's own rows; piece 1 is the rotated copy's samples.
  // Both must pass through the shared leg, the origin.
  const p0 = j.pieces[0];
  assert.ok(Math.hypot(polyAtD(p0.x, 1), polyAtD(p0.y, 1)) < 1e-12, "piece 0 misses the origin");
  const p1 = j.pieces[1];
  assert.ok(p1.points && p1.points.length > 1);
  assert.ok(p1.points.some(([x, y]) => Math.hypot(x, y) < 1e-6), "piece 1 misses the origin");
});

// ---- the speeds -----------------------------------------------------------

test("U_n is the second-kind Chebyshev, and T' = n·U_{n−1}", () => {
  assert.deepEqual(chebU(0), [1]);
  assert.deepEqual(chebU(1), [0, 2]);
  assert.deepEqual(chebU(2), [-1, 0, 4]);
  assert.deepEqual(chebU(3), [0, -4, 0, 8]);
  assert.deepEqual(chebU(6), [-1, 0, 24, 0, -80, 0, 64]);
  // T7' = 7·U6
  const T7 = chebRows(7);
  const dT7 = T7.slice(1).map((v, i) => v * (i + 1));
  assert.deepEqual(dT7, chebU(6).map((v) => 7 * v));
});

test("the Chebyshev speed pair, and the speed at a leg is never rational", () => {
  const { u, v } = chebSpeedPair(4, 7);
  assert.deepEqual(u, [0, -16, 0, 32]);
  assert.deepEqual(v, [-7, 0, 168, 0, -560, 0, 448]);
  // |C'(1)|² = a⁴ + b⁴, and a⁴ + b⁴ is never a square: no Chebyshev curve is PH
  for (const [a, b] of [[1, 2], [3, 4], [4, 7], [6, 7]]) {
    const s2 = legSpeedSquared(a, b);
    assert.equal(Number.isInteger(Math.sqrt(s2)), false, `T${a},${b}: ${s2} came out a square`);
  }
});

test("the Chebyshev speeds fed through the PH rule give an exact PH curve", () => {
  const { u, v } = chebSpeedPair(4, 7);
  const c = phFromSpeeds(u, v);
  assert.equal(c.x.length - 1, 13);
  assert.equal(c.y.length - 1, 10);
  // the derivative of the derived curve is (u² − v², 2uv)
  const dx = c.x.slice(1).map((w, i) => w * (i + 1));
  const dy = c.y.slice(1).map((w, i) => w * (i + 1));
  const ev = (p: number[], t: number) => p.reduceRight((s, w) => s * t + w, 0);
  for (const t of [-0.7, 0.1, 0.55]) {
    assert.ok(Math.abs(ev(dx, t) - (ev(u, t) ** 2 - ev(v, t) ** 2)) < 1e-9, `x′ at ${t}`);
    assert.ok(Math.abs(ev(dy, t) - 2 * ev(u, t) * ev(v, t)) < 1e-9, `y′ at ${t}`);
  }
  // and the speed is the square of the Chebyshev's: |C′| = u² + v²
  for (const t of [-0.7, 0.1, 0.55]) {
    const speed = Math.hypot(ev(dx, t), ev(dy, t));
    assert.ok(Math.abs(speed - (ev(u, t) ** 2 + ev(v, t) ** 2)) < 1e-9, `speed at ${t}`);
  }
});

test("the integration rules: one family, ten named members, only the square keeps a polynomial speed", () => {
  assert.equal(RULES.length, 10);
  const { u, v } = chebSpeedPair(4, 7);
  // the identity rule returns the speed pair itself (the direct integral)
  const id = RULES.find((r) => r.id === "identity")!;
  const vel = id.apply(u, v);
  assert.deepEqual(vel.xp, u);
  assert.deepEqual(vel.yp, v);
  // the square rule is (u² − v², 2uv), the PH velocity
  const sq = RULES.find((r) => r.id === "square")!;
  const vel2 = sq.apply(u, v);
  const ev = (p: number[], t: number) => p.reduceRight((acc, c) => acc * t + c, 0);
  for (const t of [-0.6, 0.2, 0.9]) {
    assert.ok(Math.abs(ev(vel2.xp, t) - (ev(u, t) ** 2 - ev(v, t) ** 2)) < 1e-9, `x′ at ${t}`);
    assert.ok(Math.abs(ev(vel2.yp, t) - 2 * ev(u, t) * ev(v, t)) < 1e-9, `y′ at ${t}`);
  }
  // the PH flag marks exactly the rules whose speed is u² + v²
  assert.deepEqual(RULES.filter((r) => r.ph).map((r) => r.id), ["square", "conjugate", "quarter"]);
  // the square rule on the Chebyshev speed pair is the degree 13 × 10 curve
  const c = ruleCurve(u, v, sq);
  assert.equal(c.x.length - 1, 13);
  assert.equal(c.y.length - 1, 10);
});
