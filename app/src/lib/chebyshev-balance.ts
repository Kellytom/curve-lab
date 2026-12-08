/**
 * app/src/lib/chebyshev-balance.ts — the pull to the centre, and the pair that
 * counterbalances.
 *
 * The operator, 2026-12-07: "use the idea of counterbalance to define the t curves;
 * either pull or push to the center... visually make an explaining vector or pull
 * point.... or two curves that combine to counterbalance..."
 *
 * Three exact facts this file computes, all in whole numbers:
 *
 * 1. THE PULL. At a station C(t) = (x, y) the rate at which the distance to the
 *    centre changes is (C·C′)/|C|. Negative is a pull in, positive a push out, and
 *    the pull reverses exactly where C·C′ = 0 — the nearest and farthest stations.
 * 2. THE TWO PULLS. The pull to the centre is exactly the sum of the horizontal
 *    pull −x (toward the y-axis) and the vertical pull −y (toward the x-axis).
 *    The curve is the record of how those two trade.
 * 3. THE COUNTERBALANCING PAIR. C_ab and C_ba are each other's mirror in the
 *    diagonal y = x: one's x is the other's y. Their sum, (T_a + T_b, T_a + T_b),
 *    stays on the diagonal, and
 *
 *        T_a + T_b = 2·cos((a+b)θ/2)·cos((a−b)θ/2)
 *
 *    so the diagonal position is a product of two oscillations — the mean rate
 *    (a+b)/2 and the beating difference (a−b)/2. For a pair of the same parity it
 *    is exactly 2·T_(a+b)/2·T_|a−b|/2; for a mixed pair it carries the factor
 *    (1 + t), the squared half-angle, which is the leg's own factor.
 *
 * A curve's coefficients are whole numbers, so C·C′ and the diagonal sum are
 * whole-number rows too; the arithmetic here is integer and exact.
 */

import { polyText, type Rat } from "./exp-family.ts";
import { chebRows, type Piece, type Vec2 } from "./chebyshev-joins.ts";

const trim = (p: number[]): number[] => {
  const out = [...p];
  while (out.length > 1 && out[out.length - 1] === 0) out.pop();
  return out;
};

export function polyMul(a: number[], b: number[]): number[] {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
  return out;
}

export function polyAdd(a: number[], b: number[]): number[] {
  const n = Math.max(a.length, b.length);
  const out = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) out[i] = (a[i] ?? 0) + (b[i] ?? 0);
  return trim(out);
}

export function polySub(a: number[], b: number[]): number[] {
  const n = Math.max(a.length, b.length);
  const out = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) out[i] = (a[i] ?? 0) - (b[i] ?? 0);
  return trim(out);
}

const deriv = (p: number[]): number[] => p.slice(1).map((v, i) => v * (i + 1));

const at = (p: number[], t: number): number => {
  let s = 0;
  for (let k = p.length - 1; k >= 0; k--) s = s * t + p[k];
  return s;
};

/** C·C′, the pull polynomial: its sign is the sign of the radial rate */
export function pullPolynomial(a: number, b: number): number[] {
  const x = chebRows(a);
  const y = chebRows(b);
  return trim(polyAdd(polyMul(x, deriv(x)), polyMul(y, deriv(y))));
}

export interface PullSample {
  t: number;
  at: Vec2;
  /** d|C|/dt; negative pulls in, positive pushes out */
  rate: number;
}

/** the pull at a set of stations, with the length of each station's vector */
export function pullSamples(a: number, b: number, count = 16): PullSample[] {
  const x = chebRows(a);
  const y = chebRows(b);
  const dx = deriv(x);
  const dy = deriv(y);
  const out: PullSample[] = [];
  for (let i = 0; i < count; i++) {
    // the same Chebyshev clock the drawing uses, so the arrows are evenly spread
    const t = Math.cos((Math.PI * (i + 0.5)) / count);
    const px = at(x, t);
    const py = at(y, t);
    const r = Math.hypot(px, py);
    if (r < 1e-6) continue;
    const dot = px * at(dx, t) + py * at(dy, t);
    out.push({ t, at: [px, py], rate: dot / r });
  }
  return out;
}

/** the stations where the pull reverses, C·C′ = 0; roots measured by bisection */
export function pullReversals(a: number, b: number, n = 4000): number[] {
  const p = pullPolynomial(a, b);
  const roots: number[] = [];
  const f = (t: number): number => at(p, t);
  let prev = f(-1 + 1e-9);
  for (let i = 1; i <= n; i++) {
    const t = -1 + 1e-9 + ((2 - 2e-9) * i) / n;
    const v = f(t);
    if (prev === 0) roots.push(t - (2 - 2e-9) / n);
    else if (prev * v < 0) {
      let lo = t - (2 - 2e-9) / n;
      let hi = t;
      let flo = prev;
      for (let k = 0; k < 60; k++) {
        const mid = (lo + hi) / 2;
        const fm = f(mid);
        if (flo * fm <= 0) hi = mid;
        else {
          lo = mid;
          flo = fm;
        }
      }
      roots.push((lo + hi) / 2);
    }
    prev = v;
  }
  return roots;
}

/** T_a + T_b, the diagonal coordinate (x + y) */
export function diagonalSum(a: number, b: number): number[] {
  return polyAdd(chebRows(a), chebRows(b));
}

export interface DiagonalFactor {
  /** "pair" for 2·T_m·T_n, "leg" for (1+t)·P, "none" when neither divides exactly */
  kind: "pair" | "leg" | "none";
  /** the product written out */
  text: string;
  /** the remaining polynomial after the factor, when one is left */
  quotient: number[];
  exact: boolean;
}

/** exact division by a whole-number polynomial; null when it does not divide */
function divideExact(p: number[], d: number[]): number[] | null {
  const q = new Array<number>(p.length - d.length + 1).fill(0);
  const r = [...p];
  for (let i = q.length - 1; i >= 0; i--) {
    const k = r[i + d.length - 1] / d[d.length - 1];
    if (!Number.isInteger(k)) return null;
    q[i] = k;
    for (let j = 0; j < d.length; j++) r[i + j] -= k * d[j];
  }
  return r.every((v) => Math.abs(v) < 1e-9) ? trim(q) : null;
}

const rowsText = (p: number[]): string => polyText(p.map(String) as Rat[], "t");

/**
 * Factor T_a + T_b. Same parity: the sum is exactly 2·T_m·T_n with m = (a+b)/2
 * and n = |a−b|/2 — two oscillations, the mean and the difference. Mixed parity:
 * the sum carries the factor (1 + t), the squared half-angle, and a quotient P.
 */
export function diagonalFactor(a: number, b: number): DiagonalFactor {
  const p = diagonalSum(a, b);
  if (a === b) {
    return { kind: "pair", text: `2·T${a}`, quotient: [1], exact: true };
  }
  if ((a + b) % 2 === 0) {
    const m = (a + b) / 2;
    const n = Math.abs(a - b) / 2;
    const product = (() => {
      const t1 = chebRows(m);
      const t2 = chebRows(n);
      const two = polyMul(t1, t2).map((v) => 2 * v);
      return trim(two);
    })();
    const q = divideExact(p, product);
    return { kind: "pair", text: `2·T${m}·T${n}`, quotient: q ?? [0], exact: Boolean(q) };
  }
  const leg = [1, 1];
  const q = divideExact(p, leg);
  return {
    kind: "leg",
    text: `(1 + t)·(${q ? rowsText(q) : "…"})`,
    quotient: q ?? [0],
    exact: Boolean(q),
  };
}

/** (x + y)(t) drawn as a trace: x is the parameter, y is the sum */
export function diagonalPiece(a: number, b: number): Piece {
  return { name: `x + y of T${a}, T${b}`, x: [0, 1], y: diagonalSum(a, b) };
}

/** the roots of the diagonal sum, where the curve is on the anti-diagonal */
export function diagonalZeros(a: number, b: number, n = 4000): number[] {
  const p = diagonalSum(a, b);
  const zeros: number[] = [];
  let prev = at(p, -1 + 1e-9);
  for (let i = 1; i <= n; i++) {
    const t = -1 + 1e-9 + ((2 - 2e-9) * i) / n;
    const v = at(p, t);
    if (prev * v < 0) zeros.push(t);
    if (v === 0) zeros.push(t);
    prev = v;
  }
  return zeros;
}
