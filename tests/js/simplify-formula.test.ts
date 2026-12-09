// app/src/lib/simplify-formula.ts: the two formula buttons.
//   [simplify c] is the exact scalar form when the denominator is modest, decimals otherwise;
//   [simplify f] drops terms only while the curve stays inside 5% of its short side, exact.
import test from "node:test";
import assert from "node:assert/strict";
import {
  parseMonomial,
  parseMonomialExact,
  refactorByError,
  renderExactTerms,
  renderMonomial,
  simplifyCoefficients,
  simplifyScalar,
} from "../../app/src/lib/simplify-formula.ts";

// the operator, 2026-12-09, pointing at c-0002 euler-hook (also Figs 29, 32, 49)
const EULER_HOOK_X =
  "−363/25t + 2178/25t² − 3146/15t³ + 23353/100t⁴ − 13794/125t⁵ + 1936/75t⁶ − 1089/100t⁷ + 2057/400t⁸ − 121/150t⁹";

test("the operator's formula is read term by term, powers and signs kept", () => {
  const terms = parseMonomial(EULER_HOOK_X);
  assert.ok(terms, "the example did not parse");
  assert.equal(terms.length, 9);
  assert.deepEqual(terms.map((t) => t.power), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(terms[0].coef, -363 / 25);
  assert.equal(terms[1].coef, 2178 / 25);
  assert.equal(terms[8].coef, -121 / 150);
});

test("the card's own label is dropped before parsing", () => {
  const terms = parseMonomial(`x(t) = ${EULER_HOOK_X}`);
  assert.ok(terms);
  assert.equal(terms.length, 9);
});

test("[simplify c] decimals keep every term and lose the fractions", () => {
  const out = simplifyCoefficients(EULER_HOOK_X);
  assert.ok(out);
  assert.equal(out.kept, 9);
  assert.ok(!out.text.includes("/"), "a fraction survived");
  assert.ok(out.text.startsWith("−14.52t"), out.text);
  const back = parseMonomial(out.text);
  assert.ok(back);
  assert.equal(back.length, 9);
  assert.ok(Math.abs(back[0].coef + 14.52) < 1e-9);
});

test("[simplify c] is exact when the common denominator is modest", () => {
  const out = simplifyScalar("−4/5t + 8/15t²");
  assert.ok(out);
  assert.equal(out.exact, true);
  assert.equal(out.scalar, "15");
  assert.equal(out.text, "1/15 · (−12t + 8t²)");
});

test("a scalar too large, a decimal or an integer formula is not called exact", () => {
  assert.equal(simplifyScalar(EULER_HOOK_X), null); // 1/126,000, terms in the millions
  assert.equal(simplifyScalar("0.5t + 2t²"), null);
  assert.equal(simplifyScalar("t + 2t²"), null); // already integers: nothing to pull out
});

test("a formula that is not a monomial is refused, never guessed", () => {
  for (const text of ["∫(u² − v²)dt", "w·( 1/2 − 8/3u )", "x = T6(g), y = T7"]) {
    assert.equal(parseMonomial(text), null);
    assert.equal(parseMonomialExact(text), null);
    assert.equal(simplifyCoefficients(text), null);
    assert.equal(simplifyScalar(text), null);
  }
});

test("a plus-then-minus term (the cards once printed it) is one sign", () => {
  const terms = parseMonomial("−821807959/16777216·t + -28875/131072·t^2 + 154447147/196608·t^3");
  assert.ok(terms);
  assert.equal(terms.length, 3);
  assert.ok(terms[1].coef < 0);
  assert.ok(terms[2].coef > 0);
});

test("plain powers, a dot, and a zero term", () => {
  const terms = parseMonomial("t + 2t^3 − 0.5t");
  assert.ok(terms);
  assert.deepEqual(terms.map((t) => [t.coef, t.power]), [
    [1, 1],
    [2, 3],
    [-0.5, 1],
  ]);
  const clean = simplifyCoefficients("0t + t");
  assert.ok(clean);
  assert.equal(clean.text, "t");
  assert.equal(renderMonomial([{ coef: 1, power: 1 }]), "t");
});

test("the exact renderer keeps fractions, never decimals", () => {
  const exact = parseMonomialExact("−4/5t + 8/15t²");
  assert.ok(exact);
  const text = renderExactTerms(exact);
  assert.ok(text.includes("/"));
  assert.ok(!text.includes("."));
});

test("the error-bounded refactor drops what the curve can afford, in exact fractions", () => {
  const y = parseMonomialExact("10t");
  assert.ok(y);
  assert.equal(parseMonomialExact("10t + 0.001t^3"), null); // a decimal is not exact
  const x = parseMonomialExact("10t + 1/1000t³");
  assert.ok(x);
  const ref = refactorByError(x, y, [0, 1], 100, 0.005);
  assert.ok(ref);
  assert.equal(ref.dropped, 1);
  assert.ok(ref.cost < 0.005 * 100);
  assert.equal(renderExactTerms(ref.x), "10t");
});

test("nothing is dropped when the curve cannot afford it", () => {
  const x = parseMonomialExact("10t + 10t²");
  const y = parseMonomialExact("10t");
  assert.ok(x && y);
  assert.equal(refactorByError(x, y, [0, 1], 1, 0.005), null);
});
