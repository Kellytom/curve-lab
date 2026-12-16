/**
 * app/src/lib/vine-variety.ts — deterministic variety without a random-number generator.
 *
 * Variety is sampled from a fixed low-discrepancy Halton sequence: iteration `n`
 * always returns the same point in the rational choice cube, regardless of browser,
 * session or order. The point selects only discrete exact tables — whole-number
 * offsets for the branch arc radius and the volute radius — around the original
 * hand-set rational choices, so every geometry is still built from the exact circle
 * algebra in `vine.ts`. The branch, leaf and berry counts stay fixed.
 *
 * Iteration 0 is the original hand-set vine, kept untouched as the reference.
 */

import type { TurnName } from "./vine.ts";

export interface VariantBranch {
  /** the named rational turn from the stem tangent */
  rotate: TurnName;
  rotateTurn: 1 | -1;
  /** the short branch arc before the volute */
  arcTurn: TurnName;
  arcTurnSign: 1 | -1;
  arcRadius: number;
  /** the volute radius and turn direction; its count is fixed by the branch */
  curlRadius: number;
  curlTurn: 1 | -1;
}

export interface VineVariant {
  /** deterministic Halton iteration number; 0 is the original hand-set vine */
  iteration: number;
  branches: VariantBranch[];
  leafDirs: number[];
  /** short plain-text description for the desk readout */
  summary: string;
}

/** exact rational radius offsets applied around each original branch/volute radius */
export const ARC_OFFSETS = [-20, -10, 0, 10, 20];
export const CURL_OFFSETS = [-15, -10, -5, 0, 5, 10, 15];
/** the twelve rational unit directions as whole-degree readouts */
export const LEAF_DEGREES = [0, 37, 53, 90, 127, 143, 180, -143, -127, -90, -53, -37];

/** the original vine's choices, indexed by the five BRANCHES entries in vine.ts */
export const BASE_BRANCHES: VariantBranch[] = [
  {
    rotate: "b2",
    rotateTurn: 1,
    arcTurn: "c",
    arcTurnSign: -1,
    arcRadius: 130,
    curlRadius: 110,
    curlTurn: 1,
  },
  { rotate: "a", rotateTurn: -1, arcTurn: "c", arcTurnSign: -1, arcRadius: 90, curlRadius: 80, curlTurn: -1 },
  {
    rotate: "b",
    rotateTurn: -1,
    arcTurn: "a",
    arcTurnSign: -1,
    arcRadius: 130,
    curlRadius: 100,
    curlTurn: -1,
  },
  { rotate: "c", rotateTurn: 1, arcTurn: "b", arcTurnSign: -1, arcRadius: 90, curlRadius: 80, curlTurn: 1 },
  { rotate: "c", rotateTurn: 1, arcTurn: "c", arcTurnSign: -1, arcRadius: 80, curlRadius: 65, curlTurn: 1 },
];

/** the original leaf axes, indexed by the six LEAVES entries in vine.ts */
export const BASE_LEAF_DIRS = [90, 90, 37, 0, -143, 53];

export const BASE_VARIANT: VineVariant = {
  iteration: 0,
  branches: BASE_BRANCHES,
  leafDirs: BASE_LEAF_DIRS,
  summary: "iteration 0 · the original hand-set vine",
};

/** the first n prime numbers, used as the bases of the Halton sequence */
function firstPrimes(n: number): number[] {
  const primes: number[] = [];
  let candidate = 2;
  while (primes.length < n) {
    let isPrime = true;
    for (const p of primes) {
      if (p * p > candidate) break;
      if (candidate % p === 0) {
        isPrime = false;
        break;
      }
    }
    if (isPrime) primes.push(candidate);
    candidate += 1;
  }
  return primes;
}

/** the radical-inverse Halton coordinate in [0, 1) for index n and a prime base */
export function halton(n: number, base: number): number {
  if (!Number.isInteger(n) || n < 0) throw new Error("halton expects a non-negative integer index");
  let f = 1;
  let r = 0;
  let i = n;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

const PRIMES = firstPrimes(41);

/** the d-dimensional Halton point in [0, 1)^d for deterministic iteration index n */
export function haltonPoint(n: number, dims: number): number[] {
  const bases = PRIMES.slice(0, dims);
  if (bases.length < dims) throw new Error("haltonPoint needs more primes");
  return bases.map((base) => halton(n, base));
}

const choose = <T>(table: T[], value: number): T =>
  table[Math.min(table.length - 1, Math.max(0, Math.floor(value * table.length)))];

const turnText = (name: TurnName, s: 1 | -1): string => `${name}${s === 1 ? "+" : "−"}`;

function branchSummary(branch: VariantBranch): string {
  return `${turnText(branch.rotate, branch.rotateTurn)}/${turnText(branch.arcTurn, branch.arcTurnSign)} r${branch.arcRadius} c${branch.curlRadius}${branch.curlTurn === 1 ? "L" : "R"}`;
}

/** the deterministic variant for iteration index n; n = 0 is the original vine */
export function variantFor(n: number): VineVariant {
  const iteration = Math.max(0, Math.round(Number.isFinite(n) ? n : 0));
  if (iteration === 0) return BASE_VARIANT;
  const dims = haltonPoint(iteration, 10);
  let cursor = 0;
  const next = (): number => dims[cursor++ % dims.length];
  const branches: VariantBranch[] = [];
  for (let i = 0; i < BASE_BRANCHES.length; i++) {
    const base = BASE_BRANCHES[i];
    const arcRadius = Math.max(60, base.arcRadius + choose(ARC_OFFSETS, next()));
    const curlRadius = Math.max(50, base.curlRadius + choose(CURL_OFFSETS, next()));
    branches.push({
      rotate: base.rotate,
      rotateTurn: base.rotateTurn,
      arcTurn: base.arcTurn,
      arcTurnSign: base.arcTurnSign,
      arcRadius,
      curlRadius,
      curlTurn: base.curlTurn,
    });
  }
  const leafDirs = [...BASE_LEAF_DIRS];
  return {
    iteration,
    branches,
    leafDirs,
    summary: `iteration ${iteration} · Halton point · ${branches.map(branchSummary).join(" · ")}`,
  };
}

/** clamp a stored variant index back to a non-negative integer */
export function normalizeVariant(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.round(n));
}
