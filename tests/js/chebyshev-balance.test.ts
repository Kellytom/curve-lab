// The counterbalance figures on /chebyshev/: the pull, the two pulls, and the pair.
//
// The operator, 2026-12-07: "use the idea of counterbalance to define the t curves;
// either pull or push to the center... visually make an explaining vector or pull
// point.... or two curves that combine to counterbalance".
//
// What these tests protect: the pull is a whole-number polynomial, its sign is the
// sign of the radial rate, the diagonal sum factorises exactly (2·T_m·T_n for one
// parity, (1 + t)·P for the other), and the pair C_ab / C_ba really is the mirror in
// y = x that the figure claims.

import test from "node:test";
import assert from "node:assert/strict";
import {
  diagonalFactor,
  diagonalSum,
  diagonalZeros,
  polyAdd,
  polyMul,
  pullPolynomial,
  pullReversals,
  pullSamples,
} from "../../app/src/lib/chebyshev-balance.ts";
import { chebPiece, chebRows } from "../../app/src/lib/chebyshev-joins.ts";
import { polyAtD } from "../../app/src/lib/exp-family.ts";

test("C·C′ is the pull polynomial, and its sign is the sign of the radial rate", () => {
  // T1, T2: x = t, y = 2t² − 1 → x x′ + y y′ = t + (2t² − 1)·4t = 8t³ − 3t
  assert.deepEqual(pullPolynomial(1, 2), [0, -3, 0, 8]);
  // negative (pulling in) just after t = 0, positive (pushing out) near t = 1
  const p = pullPolynomial(1, 2);
  assert.ok(polyAtD(p, 0.1) < 0);
  assert.ok(polyAtD(p, 0.9) > 0);
  // and the samples agree with the polynomial they come from
  for (const s of pullSamples(1, 2, 12)) {
    const dot = s.rate * Math.hypot(s.at[0], s.at[1]);
    assert.ok(Math.abs(dot - polyAtD(p, s.t)) < 1e-9, `station ${s.t}`);
  }
});

test("the pull reverses exactly at the roots of C·C′", () => {
  // 8t³ − 3t = t(8t² − 3): the roots are 0 and ±√(3/8)
  const roots = pullReversals(1, 2).sort((a, b) => a - b);
  assert.equal(roots.length, 3);
  assert.ok(Math.abs(roots[0] + Math.sqrt(3 / 8)) < 1e-3);
  assert.ok(Math.abs(roots[1]) < 1e-3);
  assert.ok(Math.abs(roots[2] - Math.sqrt(3 / 8)) < 1e-3);
});

test("same parity: x + y is exactly two Chebyshev polynomials", () => {
  for (const [a, b, m, n] of [[3, 5, 4, 1], [5, 7, 6, 1], [1, 3, 2, 1]] as Array<[number, number, number, number]>) {
    const f = diagonalFactor(a, b);
    assert.equal(f.kind, "pair");
    assert.equal(f.exact, true);
    assert.equal(f.text, `2·T${m}·T${n}`);
    // the identity itself, coefficient for coefficient
    const product = polyMul(chebRows(m), chebRows(n)).map((v) => 2 * v);
    const diff = polyAdd(diagonalSum(a, b), product.map((v) => -v));
    assert.ok(diff.every((v) => v === 0), `T${a}+T${b} ≠ 2·T${m}·T${n}`);
  }
});

test("mixed parity: x + y carries the leg factor (1 + t) exactly", () => {
  const f = diagonalFactor(4, 7);
  assert.equal(f.kind, "leg");
  assert.equal(f.exact, true);
  // the sum vanishes at t = −1 and the quotient has degree 6
  assert.equal(polyAtD(diagonalSum(4, 7), -1), 0);
  assert.equal(f.quotient.length - 1, 6);
  // the quotient times (1 + t) is the sum, exactly
  const back = polyMul([1, 1], f.quotient);
  const diff = polyAdd(diagonalSum(4, 7), back.map((v) => -v));
  assert.ok(diff.every((v) => v === 0));
});

test("the diagonal sum's zeros are the crossings of the diagonal", () => {
  // T3 + T5 = 2·T4·T1: the zeros are t = 0 and the four roots of T4
  const zeros = diagonalZeros(3, 5).sort((a, b) => a - b);
  assert.equal(zeros.length, 5);
  const want = [-Math.cos(Math.PI / 8), -Math.cos((3 * Math.PI) / 8), 0, Math.cos((3 * Math.PI) / 8), Math.cos(Math.PI / 8)];
  zeros.forEach((z, i) => assert.ok(Math.abs(z - want[i]) < 1e-3, `${z} vs ${want[i]}`));
});

test("T_a, T_b and T_b, T_a are each other's mirror in y = x", () => {
  const ab = chebPiece(4, 7);
  const ba = chebPiece(7, 4);
  // swapping the pair swaps the two coordinate polynomials, coefficient for coefficient
  assert.deepEqual(ab.x, ba.y);
  assert.deepEqual(ab.y, ba.x);
  // so at every station the reflection (x, y) → (y, x) carries one curve onto the other
  for (const t of [-0.8, -0.3, 0.2, 0.6, 0.95]) {
    assert.ok(Math.abs(polyAtD(ab.x, t) - polyAtD(ba.y, t)) < 1e-12);
    assert.ok(Math.abs(polyAtD(ab.y, t) - polyAtD(ba.x, t)) < 1e-12);
  }
});
