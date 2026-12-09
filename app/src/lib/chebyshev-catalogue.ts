// SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
// A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
// them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
/**
 * app/src/lib/chebyshev-catalogue.ts — is a catalogue coordinate a modified
 * Chebyshev polynomial?
 *
 * The operator, 2026-12-07: "we are investigating how modified cheb curves might
 * be the basis for all the curves we have found". This file is the test behind
 * Section II of /chebyshev/.
 *
 * "Modified" is defined twice, exactly:
 *
 *   AFFINE   P(t) = α·T_n(β·t + γ) + δ            (a shift and a scale of t, a
 *                                                   scale and a lift of P)
 *   BENT     P(t) = α·T_m(u·t + v·t³) + δ          (the /exp/ bend inside the
 *                                                   Chebyshev; degree 3m)
 *
 * Both are solved in exact fractions and checked coefficient by coefficient, so
 * a hit is exact (residual 0) and a miss carries a real relative residual.
 *
 * Method, once, for the affine case. T_n has no t^{n−1} term, so the parameter
 * is shifted by h = −p[n−1]/(n·p[n]) to kill that term. T_n's top two terms then
 * fix β² in closed form, and every remaining coefficient is compared with
 * α·T_n(βt). No search, no fit, no floats in the decision.
 *
 * Positive controls are mandatory and are part of the report: the Chebyshev
 * curves themselves must come out AFFINE, and the composed curves of /exp/ must
 * come out BENT. If the controls fail, a zero means nothing.
 *
 * Degrees ≤ 3 are reported "small": every polynomial of degree ≤ 3 is an affine
 * image of T1, T2 or T3 (4 parameters cover the whole space), so the test cannot
 * fail there and those coordinates are not evidence either way.
 */

import { chebyshevRows, type Rat } from "./exp-family.ts";
import { chebTailBound, powerToChebyshev, substitute } from "./reduction/chebyshev.ts";

// ---------------------------------------------------------------- fractions

type Q = { n: bigint; d: bigint };

function gcd(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a || 1n;
}

function fq(n: bigint, d: bigint = 1n): Q {
  if (d === 0n) throw new Error("zero denominator");
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

const add = (a: Q, b: Q): Q => fq(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: Q, b: Q): Q => fq(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a: Q, b: Q): Q => fq(a.n * b.n, a.d * b.d);
const div = (a: Q, b: Q): Q => fq(a.n * b.d, a.d * b.n);
const zero = (a: Q): boolean => a.n === 0n;
const ONE: Q = fq(1n);
const ZERO: Q = fq(0n);
const num = (a: Q): number => Number(a.n) / Number(a.d);
const absNum = (a: Q): number => Math.abs(num(a));

function parseRat(s: string): Q {
  const t = String(s).trim();
  const exp = /^(-?\d+(?:\.\d+)?)e([+-]?\d+)$/i.exec(t);
  if (exp) {
    const base = parseRat(exp[1]);
    const k = Number(exp[2]);
    const ten = fq(10n ** BigInt(Math.abs(k)));
    return k >= 0 ? mul(base, ten) : div(base, ten);
  }
  if (t.includes("/")) {
    const [n, d] = t.split("/");
    return fq(BigInt(n), BigInt(d));
  }
  if (t.includes(".")) {
    const [w, f = ""] = t.split(".");
    const sign = w.startsWith("-") ? -1n : 1n;
    const whole = BigInt(w.replace("-", "") || "0");
    const den = 10n ** BigInt(f.length);
    return fq(sign * (whole * den + BigInt(f || "0")), den);
  }
  return fq(BigInt(t));
}

/** a polynomial as coefficients, ascending, in exact fractions */
export type Poly = Q[];

export function trim(p: Poly): Poly {
  const out = [...p];
  while (out.length > 1 && zero(out[out.length - 1])) out.pop();
  return out;
}

function polyMul(a: Poly, b: Poly): Poly {
  const out = new Array<Q>(a.length + b.length - 1).fill(ZERO);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) out[i + j] = add(out[i + j], mul(a[i], b[j]));
  }
  return out;
}

function polyPow(a: Poly, k: number): Poly {
  let r: Poly = [ONE];
  for (let i = 0; i < k; i++) r = polyMul(r, a);
  return r;
}

function binom(n: number, k: number): number {
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return Math.round(r);
}

/** p(t + h), exact */
function shiftPoly(p: Poly, h: Q): Poly {
  const n = p.length - 1;
  const out = new Array<Q>(n + 1).fill(ZERO);
  for (let j = 0; j <= n; j++) {
    for (let k = 0; k <= j; k++) {
      let hp: Q = ONE;
      for (let e = 0; e < j - k; e++) hp = mul(hp, h);
      out[k] = add(out[k], mul(mul(p[j], fq(BigInt(binom(j, k)))), hp));
    }
  }
  return out;
}

/** T_n as exact fractions */
function cheb(n: number): Poly {
  return chebyshevRows(n).map((s) => parseRat(s));
}

// ---------------------------------------------------------------- the input

/**
 * Parse a printed formula: "x(t) = −12t + 78t² − 611/3t³ …;  y(t) = …".
 * Returns null when the formula is not a polynomial pair (a polyline, a sampled
 * path, a rational form), which the analysis reports rather than guesses at.
 */
export function parseFormula(plain: string): { x: Poly; y: Poly } | null {
  if (!plain.includes("x(t)") || !plain.includes("y(t)")) return null;
  if (/polyline|station|via |parametric/.test(plain.toLowerCase())) return null;
  const txt = plain
    .replace(/[−–]/g, "-")
    .replace(/\s+/g, "");
  const sides = txt.split(";").filter((s) => s.includes("x(t)") || s.includes("y(t)"));
  if (sides.length !== 2) return null;
  try {
    const x = parseSide(sides[0].split("=")[1]);
    const y = parseSide(sides[1].split("=")[1]);
    return { x, y };
  } catch {
    return null;
  }
}

const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };

function parseSide(side: string): Poly {
  // superscript digits become ^d, so "t⁴" is "t^4"
  const s = side.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (run) => "^" + [...run].map((c) => SUP[c]).join(""));
  const terms = new Map<number, Q>();
  let i = 0;
  while (i < s.length) {
    let sign = 1n;
    if (s[i] === "+" || s[i] === "-") {
      sign = s[i] === "-" ? -1n : 1n;
      i += 1;
    }
    const start = i;
    while (i < s.length && /[0-9/]/.test(s[i])) i += 1;
    const numTxt = s.slice(start, i);
    let power = 0;
    if (s[i] === "t") {
      i += 1;
      power = 1;
      if (s[i] === "^") {
        i += 1;
        const p0 = i;
        while (i < s.length && /[0-9]/.test(s[i])) i += 1;
        power = Number(s.slice(p0, i));
      }
    }
    const coef = numTxt ? parseRat(numTxt) : ONE;
    terms.set(power, add(terms.get(power) ?? ZERO, fq(coef.n * sign, coef.d)));
  }
  if (!terms.size) throw new Error("no terms");
  const top = Math.max(...terms.keys());
  const out = new Array<Q>(top + 1).fill(ZERO);
  for (const [k, v] of terms) out[k] = v;
  return out;
}

/** x = ∫(u² − v²), y = ∫2uv, constants zero; the object the plates draw */
export function fromSpeedRows(speedX: number[], speedY: number[]): { x: Poly; y: Poly } {
  // a stored decimal is read as the decimal it is (2.2 → 11/5), never rounded
  const u = speedX.map((v) => parseRat(String(v)));
  const v = speedY.map((w) => parseRat(String(w)));
  const u2 = polyMul(u, u);
  const v2 = polyMul(v, v);
  const dx = new Array<Q>(Math.max(u2.length, v2.length)).fill(ZERO).map((_, i) => sub(u2[i] ?? ZERO, v2[i] ?? ZERO));
  const dy = polyMul(u, v).map((c) => mul(c, fq(2n)));
  const integrate = (p: Poly): Poly => [ZERO, ...p.map((c, k) => div(c, fq(BigInt(k + 1))))];
  return { x: trim(integrate(dx)), y: trim(integrate(dy)) };
}

// ---------------------------------------------------------------- the tests

export type FitKind = "affine" | "bent" | "neither" | "small";

export interface Fit {
  kind: FitKind;
  degree: number;
  /** the largest coefficient error divided by the polynomial's largest coefficient */
  residual: number;
  /** the Chebyshev degree matched, or the degree the test was run at */
  n: number;
  /** β² for an affine fit */
  beta2?: number;
  /** the bend for a bent fit: m, u/v, v² */
  bend?: { m: number; ratio: number; v2: number };
}

/**
 * Is P(t) = α·T_n(βt + γ) + δ, exactly?
 * Degrees 2 and 3 are reported "small": every quadratic is affine T2 and every
 * cubic affine T3, so those pass by construction and prove nothing.
 */
export function affineFit(rows: Rat[]): Fit {
  const p = trim(rows.map(parseRat));
  const n = p.length - 1;
  if (n <= 1) return { kind: "small", degree: n, residual: 0, n };
  const L = p[n];
  const h = div(mul(p[n - 1], fq(-1n)), mul(fq(BigInt(n)), L));
  const q = shiftPoly(p, h);
  const T = cheb(n);
  if (n <= 3) return { kind: "small", degree: n, residual: 0, n };
  if (zero(q[n - 2])) return { kind: "neither", degree: n, residual: 1, n };
  const beta2 = div(mul(T[n - 2], L), mul(T[n], q[n - 2]));
  if (num(beta2) <= 0) return { kind: "neither", degree: n, residual: 1, n };
  let worst = ZERO;
  for (let k = 0; k <= n; k++) {
    // α = L / T[n], and q[k] = α·T[k]·β^{k−n} = (L/T[n])·T[k] / β^{n−k}
    const e = (n - k) / 2;
    let pred = ZERO;
    if (!zero(T[k])) {
      let betaPow: Q = ONE;
      for (let i = 0; i < e; i++) betaPow = mul(betaPow, beta2);
      pred = div(mul(T[k], L), mul(T[n], betaPow));
    }
    const diff = sub(q[k], pred);
    if (absNum(diff) > absNum(worst)) worst = diff;
  }
  let scale = 1;
  for (const c of p) scale = Math.max(scale, absNum(c));
  const residual = absNum(worst) / scale;
  return { kind: residual === 0 ? "affine" : "neither", degree: n, residual, n, beta2: num(beta2) };
}

/**
 * Is P(t) = α·T_m(u·t + v·t³) + δ, exactly? Only degrees divisible by 3 can be.
 *
 * With g = u t + v t³ and A = α·v^m, the predicted coefficients are
 * A·Σ T[k]·w^{(k−m)/2}·h^k with h = r t + t³, r = u/v and w = v². All of r, w
 * and the predicted coefficients are rational, so the check is exact — no square
 * root is ever taken.
 */
export function bentFit(rows: Rat[]): Fit {
  const p = trim(rows.map(parseRat));
  const n = p.length - 1;
  if (n % 3 !== 0) return { kind: "neither", degree: n, residual: 1, n };
  const m = n / 3;
  if (m < 2) return { kind: "small", degree: n, residual: 0, n: m };
  if (!zero(p[n - 1])) return { kind: "neither", degree: n, residual: 1, n: m };
  const T = cheb(m);
  let scale = 1;
  for (const c of p) scale = Math.max(scale, absNum(c));
  const finish = (pred: Poly): Fit => {
    let worst = 0;
    for (let k = 0; k <= n; k++) worst = Math.max(worst, absNum(sub(p[k], pred[k] ?? ZERO)));
    const residual = worst / scale;
    return {
      kind: residual === 0 ? "bent" : "neither",
      degree: n,
      residual,
      n: m,
      bend: residual === 0 ? { m, ratio: num(ratio), v2: num(w2) } : undefined,
    };
  };
  let ratio: Q = ZERO;
  let w2: Q = ZERO;
  if (m === 2) {
    // T2(g) = 2g² − 1: 2u²t² + 4uv·t⁴ + 2v²t⁶ + (δ − 1)
    if (!zero(p[1]) || !zero(p[3]) || !zero(p[5])) return { kind: "neither", degree: n, residual: 1, n: m };
    if (num(sub(mul(p[4], p[4]), mul(fq(4n), mul(p[2], p[6])))) !== 0) {
      return { kind: "neither", degree: n, residual: 1, n: m };
    }
    if (num(p[2]) <= 0 || num(p[6]) <= 0) return { kind: "neither", degree: n, residual: 1, n: m };
    // r = u/v from p[4] = 4αuv = 4A·r with A = αv² = p[6]/2
    ratio = div(p[4], mul(fq(2n), p[6]));
    w2 = div(p[6], fq(2n));
  } else {
    if (zero(p[n]) || zero(p[n - 2]) || zero(p[n - 6])) return { kind: "neither", degree: n, residual: 1, n: m };
    ratio = div(p[n - 2], mul(fq(BigInt(m)), p[n]));
    const A = div(p[n], T[m]);
    // p[n−6] = A·[T[m]·C(m,m−3)·r³ + T[m−2]/w]
    const bendTerm = mul(mul(A, T[m]), mul(fq(BigInt(binom(m, m - 3))), powQ(ratio, 3)));
    const denom = sub(p[n - 6], bendTerm);
    if (zero(denom)) return { kind: "neither", degree: n, residual: 1, n: m };
    w2 = div(mul(A, T[m - 2]), denom);
    if (num(w2) <= 0) return { kind: "neither", degree: n, residual: 1, n: m };
  }
  // predict every coefficient: A·Σ T[k]·w^{(k−m)/2}·h^k, h = r·t + t³
  const A = m === 2 ? div(p[6], fq(2n)) : div(p[n], T[m]);
  const h: Poly = [ZERO, ratio, ZERO, ONE];
  const pred = new Array<Q>(n + 1).fill(ZERO);
  for (let k = 0; k <= m; k++) {
    if (zero(T[k])) continue;
    let wp: Q = ONE;
    for (let i = 0; i < (m - k) / 2; i++) wp = mul(wp, w2);
    const coef = div(mul(A, T[k]), wp);
    const hk = polyPow(h, k);
    for (let i = 0; i < hk.length; i++) pred[i] = add(pred[i], mul(coef, hk[i]));
  }
  return finish(pred);
}

function powQ(a: Q, k: number): Q {
  let r: Q = ONE;
  for (let i = 0; i < k; i++) r = mul(r, a);
  return r;
}

// ---------------------------------------------------------------- the report

// ---------------------------------------------------------------- the report

/**
 * The algebraic difference in one coefficient.
 *
 * T_n's coefficient of t^{n−2} is exactly −n·2^{n−3} (from the standard closed form
 * T_n(t) = (n/2)·Σ (−1)^k (n−k−1)!/(k!(n−2k)!)·(2t)^{n−2k}). A modification that
 * keeps the degree is an affine change of t: shift h = −p_{n−1}/(n·p_n) to remove
 * the t^{n−1} term, then scale the value so the leading coefficient is 2^{n−1}.
 * After that, the t^{n−2} coefficient must be −n·2^{n−3}, which is the same as
 *
 *    4·c / p_n = −n
 *
 * where c is the shifted coefficient and p_n the leading one. Both sides are exact
 * fractions, so the difference is a fraction, not a measurement.
 */
export interface CoefficientTest {
  n: number;
  /** the leading coefficient, exact */
  leading: string;
  /** the t^{n−2} coefficient after the shift, exact */
  shifted: string;
  /** 4·c / p_n, exact */
  ratio: string;
  /** what T_n demands: −n */
  required: number;
  /** ratio − required, exact; 0 means this coefficient matches T_n */
  difference: string;
  same: boolean;
}

const qText = (v: Q): string => (v.d === 1n ? String(v.n) : `${v.n}/${v.d}`);

export function coefficientTest(rows: Rat[]): CoefficientTest | null {  const p = trim(rows.map(parseRat));
  const n = p.length - 1;
  if (n < 4) return null; // a quadratic or cubic matches any T_2/T_3 by construction
  const h = div(mul(p[n - 1], fq(-1n)), mul(fq(BigInt(n)), p[n]));
  const q = shiftPoly(p, h);
  const c = q[n - 2];
  const ratio = div(mul(fq(4n), c), p[n]);
  const diff = add(ratio, fq(BigInt(n)));
  return {
    n,
    leading: qText(p[n]),
    shifted: qText(c),
    ratio: qText(ratio),
    required: -n,
    difference: qText(diff),
    same: zero(diff),
  };
}


/**
 * The same polynomial in the Chebyshev basis.
 *
 * Every polynomial of degree n is exactly Σ c_k·T_k(u) on its box: a change of
 * basis, not an approximation, and no trig (T_k is built by the integer
 * recurrence). A Chebyshev curve is ONE term; a catalogue coordinate is a sum of
 * all n+1 terms unless a coefficient vanishes. That is the classification: the
 * family is dense in the Chebyshev basis where Chebyshev itself is sparse. The
 * tail bound is the project's own exact truncation guarantee (Σ|c_k| past the
 * kept term), so a simplified formula's cost is a number, not an opinion.
 */
export interface ChebExpansion {
  n: number;
  /** every non-zero term, k ascending */
  terms: Array<{ k: number; c: string }>;
  count: number;
  /** the largest term in absolute value */
  top: { k: number; c: string };
  /** the next largest, by absolute value */
  second: { k: number; c: string } | null;
  /** the top divided by the second, exact */
  ratio: string | null;
  /** the exact tail bound if only the first 2, or the first 4, terms are kept */
  tailKeep2: string;
  tailKeep4: string;
}

export function chebyshevExpansion(rows: Rat[]): ChebExpansion | null {
  const p = trim(rows.map(parseRat));
  const n = p.length - 1;
  if (n < 1) return null;
  // the catalogue's parameter box is [0, 1]: mid = 1/2, half = 1/2
  const mid = fq(1n, 2n);
  const half = fq(1n, 2n);
  const c = powerToChebyshev(substitute(p, mid, half));
  const nonzero = c.map((v, k) => ({ k, v })).filter((e) => !zero(e.v));
  const bySize = [...nonzero].sort((a, b) => absNum(b.v) - absNum(a.v));
  const top = bySize[0];
  const second = bySize[1] ?? null;
  return {
    n,
    terms: nonzero.map((e) => ({ k: e.k, c: qText(e.v) })),
    count: nonzero.length,
    top: { k: top.k, c: qText(top.v) },
    second: second ? { k: second.k, c: qText(second.v) } : null,
    ratio: second ? qText(div(top.v, second.v)) : null,
    tailKeep2: qText(chebTailBound(p, mid, half, 2)),
    tailKeep4: qText(chebTailBound(p, mid, half, 4)),
  };
}


// ---------------------------------------------------------------- the class

/**
 * The best classification of a row curve: it is an exact **PH curve**.
 *
 * The position is built as x = ∫(u² − v²), y = ∫2uv, so
 *
 *     x′² + y′² = (u² − v²)² + (2uv)² = (u² + v²)²
 *
 * — a perfect square, which is the defining identity of a Pythagorean-hodograph
 * curve. That is one algebraic condition, and a random polynomial does not meet
 * it; every row curve meets it because it is built that way. The degree follows:
 * position degree = 2·max(deg u, deg v) + 1, so the base polynomials are 7, 9,
 * 11 and 13 exactly when the speeds are degrees 3, 4, 5 and 6.
 *
 * A second, finer fact splits the rows: some speed pairs factor completely over
 * the rationals (a scalar times rational linear factors — the station form, and
 * the roots are the stations in the name), and some do not (found or fitted
 * coefficients). Both are PH; only the first is constructed from named stations.
 */
export interface ClassRow {
  uid: string;
  name: string;
  kind: "station" | "partial" | "found" | "decimal";
  uRoots: string[];
  vRoots: string[];
  uDegree: number;
  vDegree: number;
}

export interface ClassReport {
  total: number;
  ph: number;
  station: number;
  partial: number;
  found: number;
  decimal: number;
  rows: ClassRow[];
}

/** p(a·t + b), exact */
function composeLinQ(p: Poly, a: Q, b: Q): Poly {
  let out: Poly = [ZERO];
  for (let j = p.length - 1; j >= 0; j--) {
    // Horner: out = out·(a t + b) + p[j]
    const next = new Array<Q>(out.length + 1).fill(ZERO);
    for (let i = 0; i < out.length; i++) {
      next[i + 1] = add(next[i + 1], mul(out[i], a));
      next[i] = add(next[i], mul(out[i], b));
    }
    next[0] = add(next[0], p[j]);
    out = next;
  }
  return trim(out);
}

function divisors(n: bigint): bigint[] {
  const out: bigint[] = [];
  const abs = n < 0n ? -n : n;
  if (abs === 0n) return out;
  for (let i = 1n; i * i <= abs; i++) {
    if (abs % i === 0n) {
      out.push(i);
      if (i * i !== abs) out.push(abs / i);
    }
  }
  return out.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/** all rational roots with multiplicity, and what is left when none is left */
export function rationalFactor(p: Poly): { roots: Q[]; rest: Poly } {
  let q = trim(p);
  const roots: Q[] = [];
  while (q.length > 1 && zero(q[0])) {
    roots.push(ZERO);
    q = q.slice(1);
  }
  let changed = true;
  while (q.length > 1 && changed) {
    changed = false;
    const lead = q[q.length - 1];
    const cons = q[0];
    if (cons.d !== 1n) break; // a decimal coefficient: not factored here
    const nums = divisors(cons.n);
    const dens = divisors(lead.n);
    for (const num of nums) {
      for (const den of dens) {
        for (const s of [1n, -1n]) {
          const r = fq(s * num, den);
          let v: Q = ZERO;
          for (let i = q.length - 1; i >= 0; i--) v = add(mul(v, r), q[i]);
          if (zero(v)) {
            // divide by (t − r): synthetic division
            const out = new Array<Q>(q.length - 1).fill(ZERO);
            let rem: Q = ZERO;
            for (let i = q.length - 1; i >= 1; i--) {
              rem = add(q[i], mul(rem, r));
              out[i - 1] = rem;
            }
            q = trim(out);
            roots.push(r);
            changed = true;
            break;
          }
        }
        if (changed) break;
      }
      if (changed) break;
    }
  }
  return { roots, rest: q };
}

export function classifyCatalogue(inputs: CatalogueInput[]): ClassReport {
  let total = 0;
  let ph = 0;
  const counts: Record<ClassRow["kind"], number> = { station: 0, partial: 0, found: 0, decimal: 0 };
  const rows: ClassRow[] = [];
  for (const row of inputs) {
    if (!row.speedX?.length || !row.speedY?.length) continue;
    total += 1;
    const u = row.speedX.map((v) => parseRat(String(v)));
    const v = row.speedY.map((w) => parseRat(String(w)));
    const U = polyMul(u, u);
    const V = polyMul(v, v);
    // iterate over the LONGER of the two: u and v need not have the same degree
    const width = Math.max(U.length, V.length);
    const S = Array.from({ length: width }, (_, i) => add(U[i] ?? ZERO, V[i] ?? ZERO));
    // the PH identity: x′² + y′² = (u² − v²)² + (2uv)² = (u² + v²)²
    const xp = Array.from({ length: width }, (_, i) => sub(U[i] ?? ZERO, V[i] ?? ZERO));
    const yp = polyMul(u, v).map((c) => mul(c, fq(2n)));
    const lhs = trim(polyAddQ(polyMul(xp, xp), polyMul(yp, yp)));
    const rhs = trim(polyMul(S, S));
    const same = lhs.length === rhs.length && lhs.every((c, i) => zero(sub(c, rhs[i])));
    if (same) ph += 1;
    const fu = rationalFactor(u);
    const fv = rationalFactor(v);
    const uFull = fu.rest.length - 1 === 0;
    const vFull = fv.rest.length - 1 === 0;
    const decimal = u.some((c) => c.d !== 1n) || v.some((c) => c.d !== 1n);
    const kind: ClassRow["kind"] = decimal
      ? "decimal"
      : uFull && vFull
        ? "station"
        : fu.roots.length + fv.roots.length === 0
          ? "found"
          : "partial";
    counts[kind] += 1;
    rows.push({
      uid: row.uid,
      name: row.name ?? row.uid,
      kind,
      uRoots: fu.roots.map((r) => qText(r)),
      vRoots: fv.roots.map((r) => qText(r)),
      uDegree: u.length - 1,
      vDegree: v.length - 1,
    });
  }
  return { total, ph, station: counts.station, partial: counts.partial, found: counts.found, decimal: counts.decimal, rows };
}

function polyAddQ(a: Poly, b: Poly): Poly {
  const n = Math.max(a.length, b.length);
  const out = new Array<Q>(n).fill(ZERO);
  for (let i = 0; i < n; i++) out[i] = add(a[i] ?? ZERO, b[i] ?? ZERO);
  return trim(out);
}

export interface CatalogueInput {
  uid: string;
  name?: string;
  formula?: { plain?: string };
  speedX?: number[];
  speedY?: number[];
}

export interface CatalogueReport {
  formulaPairs: number;
  polylineRows: number;
  coordinates: CoordResult[]; // degree ≥ 4 only: the coordinates that can fail the test
  smallCoordinates: number;
  affineHits: number;
  bentHits: number;
  byDegree: Array<{ degree: number; coords: number; affine: number; bent: number }>;
  /** the algebraic difference, one exact fraction per coordinate, degrees 7 to 13 */
  algebraic: Array<{ uid: string; name: string; axis: "x" | "y"; test: CoefficientTest }>;
  algebraicCount: number;
  algebraicSame: number;
  closest: CoordResult[];
  rowPairs: number;
  rowAffineHits: number;
  rowBentHits: number;
  classes: ClassReport;
  controls: Control[];
}

export interface CoordResult {
  uid: string;
  name: string;
  axis: "x" | "y";
  degree: number;
  affine: Fit;
  bent: Fit;
  coef: CoefficientTest | null;
}

export interface Control {
  label: string;
  expected: FitKind;
  affine: Fit;
  bent: Fit;
}

/** the positive controls the test must pass before its zeros mean anything */
export function controls(): Control[] {
  const out: Control[] = [];
  for (const [a, b] of [[4, 7], [6, 7], [7, 8]] as Array<[number, number]>) {
    for (const [label, rows] of [
      [`x = T${a}`, chebyshevRows(a)],
      [`y = T${b}`, chebyshevRows(b)],
    ] as Array<[string, Rat[]]>) {
      out.push({ label, expected: "affine", affine: affineFit(rows), bent: bentFit(rows) });
    }
  }
  // the composed family of /exp/: T_m(g) with g = (t + c t³)/(1 + c)
  for (const [m, c] of [[2, "1/2"], [3, "1/2"], [4, "1/3"]] as Array<[number, string]>) {
    const gf = parseRat(c);
    const g = [ZERO, div(ONE, add(ONE, gf)), ZERO, div(gf, add(ONE, gf))];
    const T = cheb(m);
    const p = new Array<Q>(3 * m + 1).fill(ZERO);
    for (let k = 0; k <= m; k++) {
      if (zero(T[k])) continue;
      const hk = polyPow(g, k);
      for (let i = 0; i < hk.length; i++) p[i] = add(p[i], mul(T[k], hk[i]));
    }
    const rows = p.map((v) => (v.d === 1n ? String(v.n) : `${v.n}/${v.d}`));
    out.push({
      label: `T${m}(g), g = (t + ${c} t³)/(1 + ${c})`,
      expected: "bent",
      affine: affineFit(rows),
      bent: bentFit(rows),
    });
  }
  return out;
}

export function analyse(inputs: CatalogueInput[]): CatalogueReport {
  const coordinates: CoordResult[] = [];
  let formulaPairs = 0;
  let polylineRows = 0;
  let small = 0;

  for (const row of inputs) {
    const plain = row.formula?.plain;
    if (!plain) continue;
    const parsed = parseFormula(plain);
    if (!parsed) {
      polylineRows += 1;
      continue;
    }
    formulaPairs += 1;
    for (const axis of ["x", "y"] as const) {
      const rows = parsed[axis].map((v) => (v.d === 1n ? String(v.n) : `${v.n}/${v.d}`));
      const affine = affineFit(rows);
      const bent = bentFit(rows);
      if (affine.degree < 4) small += 1;
      else
        coordinates.push({
          uid: row.uid,
          name: row.name ?? row.uid,
          axis,
          degree: affine.degree,
          affine,
          bent,
          coef: coefficientTest(rows),
        });
    }
  }

  // the second object: the curve built from the stored speed rows (the one the
  // plates draw). R7 records that it is not the printed formula for 40 curves.
  let rowPairs = 0;
  let rowAffine = 0;
  let rowBent = 0;
  for (const row of inputs) {
    if (!row.speedX?.length || !row.speedY?.length) continue;
    rowPairs += 1;
    const built = fromSpeedRows(row.speedX, row.speedY);
    for (const axis of ["x", "y"] as const) {
      const rows = built[axis].map((v) => (v.d === 1n ? String(v.n) : `${v.n}/${v.d}`));
      if (affineFit(rows).kind === "affine") rowAffine += 1;
      if (bentFit(rows).kind === "bent") rowBent += 1;
    }
  }

  const degrees = [...new Set(coordinates.map((c) => c.degree))].sort((a, b) => a - b);
  const byDegree = degrees.map((degree) => {
    const set = coordinates.filter((c) => c.degree === degree);
    return {
      degree,
      coords: set.length,
      affine: set.filter((c) => c.affine.kind === "affine").length,
      bent: set.filter((c) => c.bent.kind === "bent").length,
    };
  });

  const closest = [...coordinates]
    .sort((a, b) => Math.min(a.affine.residual, a.bent.residual) - Math.min(b.affine.residual, b.bent.residual))
    .slice(0, 6);

  const algebraic = coordinates
    .filter((c) => c.coef && c.degree >= 7 && c.degree <= 13)
    .map((c) => ({ uid: c.uid, name: c.name, axis: c.axis, test: c.coef! }));

  return {
    formulaPairs,
    polylineRows,
    coordinates,
    smallCoordinates: small,
    affineHits: coordinates.filter((c) => c.affine.kind === "affine").length,
    bentHits: coordinates.filter((c) => c.bent.kind === "bent").length,
    byDegree,
    closest,
    rowPairs,
    rowAffineHits: rowAffine,
    rowBentHits: rowBent,
    classes: classifyCatalogue(inputs),
    algebraic,
    algebraicCount: algebraic.length,
    algebraicSame: algebraic.filter((a) => a.test.same).length,
    controls: controls(),
  };
}
