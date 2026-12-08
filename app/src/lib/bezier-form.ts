/**
 * app/src/lib/bezier-form.ts — the same polynomial, in the Bernstein basis.
 *
 * A polynomial of degree n is exactly a Bézier curve of degree n:
 *
 *     P(t) = Σ a_k t^k = Σ b_k·C(n,k)·t^k·(1−t)^(n−k)
 *
 * and the control points b_k are a linear change of basis, computed here in exact
 * fractions. Nothing is fitted and nothing is lost: the control points are the same
 * curve written the way a drawing program holds it. Degree elevation is the same
 * idea with n+1, and it too is exact.
 *
 * Why this matters for the catalogue: every one of our curves and every Chebyshev
 * curve is already a high-degree Bézier of its own degree. The only approximation
 * in the Inkscape export is the chain of *cubics*, because the editor holds cubic
 * spans; that chain carries a measured deviation.
 *
 * Relations used (exact, whole-number fractions):
 *
 *     t^j = Σ_{k=j..n} (C(k,j)/C(n,j))·B_k(t),   so   b_k = Σ_{j≤k} a_j·C(k,j)/C(n,j)
 *     degree elevation:  b'_k = (k/(n+1))·b_{k−1} + (1 − k/(n+1))·b_k
 */

type Q = { n: bigint; d: bigint };

function gcd(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a || 1n;
}

export function q(n: bigint, d = 1n): Q {
  if (d < 0n) [n, d] = [-n, -d];
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

const add = (a: Q, b: Q): Q => q(a.n * b.d + b.n * a.d, a.d * b.d);
const mul = (a: Q, b: Q): Q => q(a.n * b.n, a.d * b.d);
const div = (a: Q, b: Q): Q => q(a.n * b.d, a.d * b.n);
const ZERO = q(0n);
const ONE = q(1n);

export function qText(v: Q): string {
  return v.d === 1n ? String(v.n) : `${v.n}/${v.d}`;
}

export function qParse(text: string): Q {
  const [a, b] = String(text).split("/");
  return q(BigInt(a), BigInt(b ?? "1"));
}

const binom = (n: number, k: number): bigint => {
  if (k < 0 || k > n) return 0n;
  let r = 1n;
  for (let i = 0n; i < BigInt(k); i++) r = (r * (BigInt(n) - i)) / (i + 1n);
  return r;
};

/** power-basis coefficients (ascending) → Bernstein control points */
export function powerToBezier(rows: Array<Q | string | number>): Q[] {
  const a = rows.map((r) => (typeof r === "string" ? qParse(r) : typeof r === "number" ? q(BigInt(r)) : r));
  const n = a.length - 1;
  const out: Q[] = [];
  for (let k = 0; k <= n; k++) {
    let s = ZERO;
    for (let j = 0; j <= k; j++) s = add(s, mul(a[j], q(binom(k, j), binom(n, j))));
    out.push(s);
  }
  return out;
}

/**
 * Bernstein control points → power-basis coefficients. The exact inverse is
 *     a_j = C(n,j)·Σ_{k=0..j} (−1)^(j−k)·C(j,k)·b_k
 */
export function bezierToPower(controls: Array<Q | string | number>): Q[] {
  const b = controls.map((r) => (typeof r === "string" ? qParse(r) : typeof r === "number" ? q(BigInt(r)) : r));
  const n = b.length - 1;
  const out: Array<Q> = [];
  for (let j = 0; j <= n; j++) {
    let s = ZERO;
    for (let k = 0; k <= j; k++) {
      const sign = (j - k) % 2 === 0 ? 1n : -1n;
      s = add(s, mul(q(sign), mul(b[k], q(binom(j, k)))));
    }
    out.push(mul(q(binom(n, j)), s));
  }
  return out;
}

/** exact degree elevation by one: n+1 control points of the same curve */
export function elevate(controls: Q[]): Q[] {
  const n = controls.length - 1;
  const out: Q[] = [controls[0]];
  for (let k = 1; k <= n; k++) {
    const w = q(BigInt(k), BigInt(n + 1));
    out.push(add(mul(w, controls[k - 1]), mul(add(ONE, mul(q(-1n), w)), controls[k])));
  }
  out.push(controls[n]);
  return out;
}

/** split at u by de Casteljau: two exact Bézier chains of the same degree */
export function split(controls: Q[], u: Q): { left: Q[]; right: Q[] } {
  const n = controls.length - 1;
  let work = [...controls];
  const left: Q[] = [work[0]];
  const right: Q[] = [work[n]];
  for (let level = 1; level <= n; level++) {
    work = work.slice(0, n - level + 1).map((c, i) => add(mul(add(ONE, mul(q(-1n), u)), c), mul(u, work[i + 1])));
    left.push(work[0]);
    right.unshift(work[work.length - 1]);
  }
  return { left, right };
}
