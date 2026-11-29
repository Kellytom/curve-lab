/**
 * The rational arithmetic, checked three ways.
 *
 *   1. **Properties** (fast-check): normalisation is idempotent, the denominator is
 *      positive, `a + b - b = a`, `a × (1/a) = 1`, ordering is total.
 *   2. **Parity** against Python's `fractions.Fraction`, through a fixed fixture of
 *      200 seeded pairs — the cross-language guard, because two implementations that
 *      must agree is how a drift gets caught.
 *   3. **The JSON form**: a rational serialises to a string, never a BigInt.
 *
 * Run: node --test tests/js/exact.test.ts
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import {
  ONE,
  ZERO,
  fromJSON,
  limitDenominator,
  max,
  min,
  pow,
  rat,
  ser,
  sign,
} from "../../app/src/lib/exact.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const FIXTURE = JSON.parse(readFileSync(path.join(ROOT, "tests", "fixtures", "exact-parity.json"), "utf8"));

const integer = fc.bigInt({ min: -10_000n, max: 10_000n });
const nonZero = integer.filter((n) => BigInt(n) !== 0n);
const anyRat = fc.tuple(integer, nonZero).map(([n, d]) => rat(`${n}/${d}`));

describe("rational arithmetic", () => {
  test("normalisation is idempotent and the denominator is positive", () => {
    fc.assert(
      fc.property(integer, nonZero, (n, d) => {
        const a = rat(`${n}/${d}`);
        const b = rat(`${a.n}/${a.d}`);
        assert.equal(a.toString(), b.toString());
        assert.ok(a.d > 0n, "denominator is positive");
        const g = (x: bigint, y: bigint): bigint => (y ? g(y, x % y) : x < 0n ? -x : x);
        assert.equal(g(a.n, a.d), 1n, "already in lowest terms");
      }),
      { numRuns: 300 },
    );
  });

  test("a + b - b = a, and a * (1/a) = 1", () => {
    fc.assert(
      fc.property(anyRat, anyRat, (a, b) => {
        assert.ok(a.add(b).sub(b).equals(a), "add then subtract");
        assert.ok(a.mul(b).equals(b.mul(a)), "multiplication commutes");
        if (!a.isZero()) assert.ok(a.mul(ONE.div(a)).equals(ONE), "reciprocal");
      }),
      { numRuns: 300 },
    );
  });

  test("ordering is total and consistent with the difference", () => {
    fc.assert(
      fc.property(anyRat, anyRat, (a, b) => {
        const c = a.compare(b);
        assert.equal(c === 0, a.equals(b));
        assert.equal(c, sign(a.sub(b)), "compare and subtraction agree");
        assert.ok(min(a, b).compare(max(a, b)) <= 0);
      }),
      { numRuns: 300 },
    );
  });

  test("integer powers are exact and negative powers invert", () => {
    fc.assert(
      fc.property(
        anyRat.filter((a) => !a.isZero()),
        fc.integer({ min: -4, max: 6 }),
        (a, e) => {
          const p = pow(a, e);
          assert.ok(p.mul(pow(a, -e)).equals(ONE), `${a}^${e} * ${a}^${-e} = 1`);
        },
      ),
      { numRuns: 200 },
    );
  });

  test("a rational is stored as a string, never a BigInt", () => {
    const a = rat("3/4");
    assert.equal(ser(a), "3/4");
    assert.equal(fromJSON(ser(a)).equals(a), true);
    assert.throws(
      () => JSON.stringify({ n: 3n }),
      /BigInt/,
      "BigInt cannot be serialised, which is why ser() exists",
    );
    assert.equal(JSON.stringify({ a: ser(a) }), '{"a":"3/4"}');
  });

  test("limitDenominator stays inside the limit and near the value", () => {
    fc.assert(
      fc.property(anyRat, fc.bigInt({ min: 2n, max: 10_000n }), (a, limit) => {
        const b = limitDenominator(a, limit);
        assert.ok(b.d <= limit, `${b.d} <= ${limit}`);
        const error = Math.abs(b.toNumber() - a.toNumber());
        assert.ok(error <= 1 / Number(limit), `error ${error} within 1/${limit}`);
      }),
      { numRuns: 200 },
    );
  });

  test("parity with Python's Fraction on 200 seeded pairs", () => {
    assert.equal(FIXTURE.rows.length, 200);
    for (const row of FIXTURE.rows) {
      const a = rat(row.a);
      const b = rat(row.b);
      assert.equal(ser(a.add(b)), row.sum, `${row.a} + ${row.b}`);
      assert.equal(ser(a.sub(b)), row.difference, `${row.a} - ${row.b}`);
      assert.equal(ser(a.mul(b)), row.product, `${row.a} * ${row.b}`);
      assert.equal(ser(a.div(b)), row.quotient, `${row.a} / ${row.b}`);
    }
  });

  test("zero and one behave", () => {
    assert.ok(ZERO.isZero());
    assert.ok(!ONE.isZero());
    assert.ok(ONE.isInteger());
    assert.equal(rat(5).toString(), "5");
    assert.throws(() => rat("1/0"), /denominator zero/);
  });
});
