// app/src/lib/simplify-formula.ts: the two formula buttons read a monomial written the
// way the cards print it, and write it back as decimals (and, for [simplify f], with the
// terms under 1% of the largest dropped). These tests pin the operator's own example.
import test from "node:test";
import assert from "node:assert/strict";
import {
  parseMonomial,
  renderMonomial,
  simplifyCoefficients,
  simplifyScalar,
  simplifyTerms,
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

test("[simplify c] keeps every term and removes the fractions", () => {
  const out = simplifyCoefficients(EULER_HOOK_X);
  assert.ok(out);
  assert.equal(out.kept, 9);
  assert.equal(out.total, 9);
  assert.ok(!out.text.includes("/"), "a fraction survived");
  assert.ok(out.text.startsWith("−14.52t"), out.text);
  assert.ok(out.text.includes(" + 87.12t²"), out.text);
  // and the rendered text parses back to the same terms, within rounding
  const back = parseMonomial(out.text);
  assert.ok(back);
  assert.equal(back.length, 9);
  assert.ok(Math.abs(back[0].coef + 14.52) < 1e-9);
});

test("[simplify f] drops the small terms and says how many it kept", () => {
  const out = simplifyTerms(EULER_HOOK_X, 0.1);
  assert.ok(out);
  assert.equal(out.total, 9);
  assert.equal(out.kept, 5);
  assert.ok(!out.text.includes("t⁸"), "a small term survived");
  assert.ok(!out.text.includes("t⁹"), "a small term survived");
});

test("the card's own label is dropped before parsing", () => {
  const terms = parseMonomial(`x(t) = ${EULER_HOOK_X}`);
  assert.ok(terms);
  assert.equal(terms.length, 9);
  assert.equal(terms[0].coef, -363 / 25);
});

test("[simplify f] reports what the dropped terms were worth", () => {
  const out = simplifyTerms(EULER_HOOK_X, 0.1);
  assert.ok(out);
  // the largest dropped term is 14.52 against the largest term 233.53
  assert.ok(Math.abs((out.largestDroppedShare ?? 0) - 14.52 / (23353 / 100)) < 1e-9, String(out.largestDroppedShare));
});

test("a formula that is not a monomial is refused, never guessed", () => {
  assert.equal(parseMonomial("∫(u² − v²)dt"), null);
  assert.equal(parseMonomial("w·( 1/2 − 8/3u )"), null);
  assert.equal(parseMonomial("x = T6(g), y = T7"), null);
  assert.equal(simplifyCoefficients("∫(u² − v²)dt"), null);
});

test("a plus-then-minus term (the cards once printed it) is read as one sign", () => {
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


test("[simplify c] is exact when the common denominator is modest", () => {
  const out = simplifyScalar("−4/5t + 8/15t²");
  assert.ok(out);
  assert.equal(out.exact, true);
  assert.equal(out.scalar, "15");
  assert.equal(out.text, "1/15 · (−12t + 8t²)");
});

test("a scalar too large falls back to decimals, and a decimal is never called exact", () => {
  const c0002 = "−363/25t + 2178/25t² − 3146/15t³ + 23353/100t⁴ − 13794/125t⁵ + 1936/75t⁶ − 1089/100t⁷ + 2057/400t⁸ − 121/150t⁹";
  assert.equal(simplifyScalar(c0002), null); // 1/126,000 with terms in the millions
  assert.equal(simplifyScalar("0.5t + 2t²"), null);
  assert.equal(simplifyScalar("t + 2t²"), null); // already integers: nothing to pull out
});
