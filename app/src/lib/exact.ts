/**
 * exact.ts — the typed face of the rational arithmetic.
 *
 * One implementation lives in `workbench/exact.js` (a normalised BigInt pair, 100
 * lines, loaded by the pages as a plain script). This file gives TypeScript a typed
 * entry point and adds the four operations the maths needed and did not have:
 * `pow`, `min`/`max`, `limitDenominator` and a JSON form that is a **string**.
 *
 * Why the string matters: `JSON.stringify(1n)` throws, and every manifest in this
 * project is JSONL. A rational that cannot be written down is not a record.
 */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

export type Rational = {
  readonly n: bigint;
  readonly d: bigint;
  add(other: RationalInput): Rational;
  sub(other: RationalInput): Rational;
  mul(other: RationalInput): Rational;
  div(other: RationalInput): Rational;
  neg(): Rational;
  abs(): Rational;
  compare(other: RationalInput): -1 | 0 | 1;
  equals(other: RationalInput): boolean;
  isZero(): boolean;
  isInteger(): boolean;
  toNumber(): number;
  toString(): string;
};

export type RationalInput = Rational | bigint | number | string;

type RationalCtor = {
  new (n: bigint | number, d?: bigint | number): Rational;
  from(value: RationalInput): Rational;
};

const impl = require("../../../workbench/exact.js") as { Rational: RationalCtor };
const Ctor = impl.Rational;

/** Build a rational from anything the implementation understands. */
export const rat = (value: RationalInput): Rational => Ctor.from(value);

/** From a numerator and denominator, both BigInt. `rat("3/4")` is the string form. */
export const ratio = (n: bigint, d: bigint = 1n): Rational => new Ctor(n, d);

export const ZERO = rat(0);
export const ONE = rat(1);

/** `n` to an integer power; negative powers invert. */
export function pow(base: Rational, exponent: number): Rational {
  if (!Number.isInteger(exponent)) throw new TypeError("an exact power needs a whole exponent");
  let result = ONE;
  let e = Math.abs(exponent);
  while (e > 0) {
    if (e & 1) result = result.mul(base);
    base = base.mul(base);
    e >>= 1;
  }
  return exponent < 0 ? ONE.div(result) : result;
}

export const min = (a: Rational, b: Rational): Rational => (a.compare(b) <= 0 ? a : b);
export const max = (a: Rational, b: Rational): Rational => (a.compare(b) >= 0 ? a : b);

/** The sign as -1, 0 or 1, without building a number. */
export const sign = (a: Rational): -1 | 0 | 1 => (a.n < 0n ? -1 : a.n > 0n ? 1 : 0);

/**
 * The closest rational with denominator at most `limit` — Python's
 * `Fraction.limit_denominator`, the same continued-fraction walk, on BigInt.
 * For display only: the exact value stays `a`.
 */
export function limitDenominator(a: Rational, limit: bigint): Rational {
  if (limit < 1n) throw new RangeError("the denominator limit must be at least 1");
  if (a.d <= limit) return a;

  const negative = a.n < 0n;
  const targetN = negative ? -a.n : a.n;
  const targetD = a.d;

  let [p0, q0, p1, q1] = [0n, 1n, 1n, 0n];
  let [n, d] = [targetN, targetD];

  while (d !== 0n) {
    const whole = n / d;
    const q2 = q0 + whole * q1;
    if (q2 > limit) break;
    const p2 = p0 + whole * p1;
    [p0, q0, p1, q1] = [p1, q1, p2, q2];
    [n, d] = [d, n - whole * d];
  }

  const k = (limit - q0) / q1;
  const b1n = p0 + k * p1;
  const b1d = q0 + k * q1;

  // |b1 - a| compared with |p1/q1 - a|, without dividing
  const error1 =
    (b1n * targetD - targetN * b1d < 0n ? targetN * b1d - b1n * targetD : b1n * targetD - targetN * b1d) * q1;
  const error2 =
    (p1 * targetD - targetN * q1 < 0n ? targetN * q1 - p1 * targetD : p1 * targetD - targetN * q1) * b1d;

  const useB1 = error1 < error2;
  const chosenN = useB1 ? b1n : p1;
  const chosenD = useB1 ? b1d : q1;
  return ratio(negative ? -chosenN : chosenN, chosenD);
}

/* ---------- the JSON form: always a string ---------- */

/** `"3/4"`, `"-5"` — never a BigInt, which `JSON.stringify` refuses. */
export const ser = (a: Rational): string => a.toString();

export const fromJSON = (value: string): Rational => {
  if (typeof value !== "string") throw new TypeError("a stored rational is a string like '3/4'");
  return rat(value);
};
