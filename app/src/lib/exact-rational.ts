/**
 * app/src/lib/exact-rational.ts — the one exact fraction and polynomial layer.
 *
 * A curve here is a formula, and the formula is carried in exact fractions until the
 * drawing is written. `scripts/export_cubic_chain.ts` and the catalogue reconstruction
 * in `catalogue-family.ts` share this file, so a rational number and a polynomial
 * product have one definition in the repository, not two.
 *
 * A value is `{ n, d }` in lowest terms with `d > 0`; a polynomial is ascending, so
 * `[1, 0, -1]` is 1 − t².
 */

export type Qa = { n: bigint; d: bigint };

const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a || 1n;
};

export const q = (n: bigint, d = 1n): Qa => {
  if (d < 0n) [n, d] = [-n, -d];
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
};

export const ZERO: Qa = q(0n);
export const ONE: Qa = q(1n);

export const qadd = (a: Qa, b: Qa): Qa => q(a.n * b.d + b.n * a.d, a.d * b.d);
export const qsub = (a: Qa, b: Qa): Qa => q(a.n * b.d - b.n * a.d, a.d * b.d);
export const qmul = (a: Qa, b: Qa): Qa => q(a.n * b.n, a.d * b.d);
export const qdiv = (a: Qa, b: Qa): Qa => q(a.n * b.d, a.d * b.n);
export const qneg = (a: Qa): Qa => q(-a.n, a.d);
export const qisZero = (a: Qa): boolean => a.n === 0n;

/** the double nearest a fraction: the drawing is written in doubles, the record is not */
export const num = (c: Qa): number => Number(c.n) / Number(c.d);

/** a fraction written as a whole number or n/d */
export const qLabel = (a: Qa): string => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`);

/** a readable decimal of an exact fraction, without converting huge numerators to floats */
export function qDecimal(x: Qa, places = 6): string {
  const negative = x.n < 0n;
  const n = negative ? -x.n : x.n;
  const scale = 10n ** BigInt(places);
  const scaled = (n * scale) / x.d;
  if (scaled === 0n && n !== 0n) {
    return `${negative ? "-" : ""}<0.${"0".repeat(Math.max(0, places - 1))}1`;
  }
  const whole = scaled / scale;
  let frac = (scaled % scale).toString().padStart(places, "0");
  frac = frac.replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole}${frac ? `.${frac}` : ""}`;
}

/** a rational literal kept exact: rat(1, 6) is 1/6, not the nearest double */
export const rat = (n: number, d = 1): Qa => q(BigInt(n), BigInt(d));

/** the exact value of a stored number: an integer as itself, a decimal as its fraction */
export const fromNumber = (v: number, places = 1e12): Qa =>
  Number.isInteger(v) ? q(BigInt(v)) : q(BigInt(Math.round(v * places)), BigInt(places));

export const polyMul = (a: Qa[], b: Qa[]): Qa[] => {
  const o = Array.from({ length: a.length + b.length - 1 }, () => ZERO);
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < b.length; j++) o[i + j] = qadd(o[i + j], qmul(a[i], b[j]));
  return o;
};

export const polyAdd = (a: Qa[], b: Qa[]): Qa[] => {
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => qadd(a[i] ?? ZERO, b[i] ?? ZERO));
};

export const polySub = (a: Qa[], b: Qa[]): Qa[] => {
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => qsub(a[i] ?? ZERO, b[i] ?? ZERO));
};

export const polyScale = (a: Qa[], k: Qa): Qa[] => a.map((c) => qmul(c, k));

export const polyNeg = (a: Qa[]): Qa[] => a.map(qneg);

export const polyDeriv = (a: Qa[]): Qa[] => a.slice(1).map((c, i) => qmul(c, q(BigInt(i + 1))));

export const polyIntegral = (a: Qa[]): Qa[] => [ZERO, ...a.map((c, i) => qdiv(c, q(BigInt(i + 1))))];

/** t ↦ −t: the even coefficients stay, the odd ones change sign */
export const polyMirrorParameter = (a: Qa[]): Qa[] => a.map((c, k) => (k % 2 === 0 ? c : qneg(c)));

export const polyPow = (a: Qa[], power: number): Qa[] => {
  let out: Qa[] = [ONE];
  for (let i = 0; i < power; i++) out = polyMul(out, a);
  return out;
};

/** trim a trailing zero coefficient so a degree is the degree it claims */
export const polyTrim = (a: Qa[]): Qa[] => {
  const out = [...a];
  while (out.length > 1 && qisZero(out[out.length - 1])) out.pop();
  return out;
};

export const evalQ = (a: Qa[], t: number): number => a.reduceRight((s, c) => s * t + num(c), 0);

/** Horner in exact fractions, for one exact point */
export const evalExact = (a: Qa[], t: Qa): Qa => {
  let s = ZERO;
  for (let i = a.length - 1; i >= 0; i--) s = qadd(qmul(s, t), a[i]);
  return s;
};
