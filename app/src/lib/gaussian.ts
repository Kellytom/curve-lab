/**
 * app/src/lib/gaussian.ts — exact Gaussian rationals: pairs of exact fractions
 * (a + b·i) with a and b rational, built on `exact-rational.ts`.
 *
 * Multiplication is the complex rule
 *
 *     (a, b) · (c, d) = (ac − bd, ad + bc)
 *
 * so one multiplication both turns and scales a point, and a quotient
 *
 *     (a, b) / (c, d) = (a, b) · (c, −d) / (c² + d²)
 *
 * is a Möbius inversion in one line. Every part stays a ratio of whole numbers;
 * no decimal angle and no square root enters the arithmetic.
 */

import { q, qadd, qsub, qmul, qdiv, qneg, rat, ZERO, ONE, type Qa } from "./exact-rational.ts";

export interface Gi {
  re: Qa;
  im: Qa;
}

export const gi = (re: Qa, im: Qa = ZERO): Gi => ({ re, im });
export const GI_ZERO: Gi = { re: ZERO, im: ZERO };
export const GI_ONE: Gi = { re: ONE, im: ZERO };
/** the quarter-turn unit i = 0 + 1i */
export const GI_I: Gi = { re: ZERO, im: ONE };

/** a Gaussian rational from whole-number fractions: reN/reD + (imN/imD)·i */
export const giRat = (reN: number, reD: number, imN: number, imD: number): Gi =>
  gi(rat(reN, reD), rat(imN, imD));

export const giEq = (a: Gi, b: Gi): boolean =>
  a.re.n === b.re.n && a.re.d === b.re.d && a.im.n === b.im.n && a.im.d === b.im.d;

export const giIsZero = (a: Gi): boolean => a.re.n === 0n && a.im.n === 0n;

export const giAdd = (a: Gi, b: Gi): Gi => ({ re: qadd(a.re, b.re), im: qadd(a.im, b.im) });
export const giSub = (a: Gi, b: Gi): Gi => ({ re: qsub(a.re, b.re), im: qsub(a.im, b.im) });
export const giNeg = (a: Gi): Gi => ({ re: qneg(a.re), im: qneg(a.im) });
export const giScale = (k: Qa, a: Gi): Gi => ({ re: qmul(k, a.re), im: qmul(k, a.im) });
export const giConj = (a: Gi): Gi => ({ re: a.re, im: qneg(a.im) });

/** a real model pair (x, y) read as one Gaussian rational x + y·i */
export const giFromVec = (p: { x: Qa; y: Qa }): Gi => ({ re: p.x, im: p.y });
/** a Gaussian rational written back as its real pair (re, im) */
export const giToVec = (z: Gi): { x: Qa; y: Qa } => ({ x: z.re, y: z.im });

/** (a + bi)(c + di) = (ac − bd) + (ad + bc)i */
export const giMul = (a: Gi, b: Gi): Gi => ({
  re: qsub(qmul(a.re, b.re), qmul(a.im, b.im)),
  im: qadd(qmul(a.re, b.im), qmul(a.im, b.re)),
});

/** the squared length a² + b², exact and never negative */
export const giNorm2 = (a: Gi): Qa => qadd(qmul(a.re, a.re), qmul(a.im, a.im));

/** the reciprocal of a non-zero Gaussian rational: (a − bi)/(a² + b²) */
export const giInv = (a: Gi): Gi => {
  const n = giNorm2(a);
  if (n.n === 0n) throw new Error("division by zero Gaussian rational");
  return { re: qdiv(a.re, n), im: qdiv(qneg(a.im), n) };
};

/** the quotient a / b = a · conj(b) / |b|², in one exact step */
export const giDiv = (a: Gi, b: Gi): Gi => {
  const n = giNorm2(b);
  if (n.n === 0n) throw new Error("division by zero Gaussian rational");
  const top = giMul(a, giConj(b));
  return { re: qdiv(top.re, n), im: qdiv(top.im, n) };
};

/** whole-number power, including negative powers via the reciprocal */
export const giPow = (a: Gi, n: number): Gi => {
  if (!Number.isInteger(n)) throw new Error("giPow expects an integer power");
  if (n === 0) return GI_ONE;
  if (n < 0) return giPow(giInv(a), -n);
  let out = GI_ONE;
  let base = a;
  let k = n;
  while (k > 0) {
    if (k & 1) out = giMul(out, base);
    base = giMul(base, base);
    k >>= 1;
  }
  return out;
};

/** exact value of a stored decimal as a Gaussian rational (for readouts only) */
export const giFromNumbers = (re: number, im: number): Gi => ({
  re: q(BigInt(Math.round(re * 1e12)), 1000000000000n),
  im: q(BigInt(Math.round(im * 1e12)), 1000000000000n),
});

export const giToString = (a: Gi): string => {
  const f = (x: Qa): string => (x.d === 1n ? `${x.n}` : `${x.n}/${x.d}`);
  if (a.im.n === 0n) return f(a.re);
  if (a.re.n === 0n) return `${f(a.im)}i`;
  return a.im.n < 0n ? `${f(a.re)} − ${f(qneg(a.im))}i` : `${f(a.re)} + ${f(a.im)}i`;
};
