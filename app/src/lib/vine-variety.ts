/**
 * app/src/lib/vine-variety.ts — deterministic variety without a random-number generator.
 *
 * Variety is sampled from a fixed low-discrepancy Halton sequence: iteration `n`
 * always returns the same point in the rational choice space, regardless of browser,
 * session or order. The point proposes choices from exact rational tables: spine
 * curvature radii, crown radius and arc count, branch stations/sides/arcs/curls,
 * subbranch parents and interior stations, leaf stations/axes and berry positions.
 *
 * Iteration 0 is the original hand-set vine, kept untouched as the reference.
 * The gallery repair pass accepts only clear proposals from these desired choices.
 */

import type { TurnName } from "./vine.ts";

export interface VariantStemStep {
  turnName: TurnName;
  turn: 1 | -1;
  radius: number;
}

export interface VariantBranch {
  id: string;
  /** index in the stem stations (0 = foot); 1..stem.length */
  node: number;
  rotate: TurnName;
  rotateTurn: 1 | -1;
  arcTurn: TurnName;
  arcTurnSign: 1 | -1;
  arcRadius: number;
  curlRadius: number;
  curlCount: number;
  curlTurn: 1 | -1;
}

export interface VariantSubBranch {
  id: string;
  /** parent branch id (a main branch, or an earlier subbranch) */
  parent: string;
  /** interior station index on the parent, strictly before its volute end */
  parentStation: number;
  rotate: TurnName;
  rotateTurn: 1 | -1;
  arcTurn: TurnName;
  arcTurnSign: 1 | -1;
  arcRadius: number;
  curlRadius: number;
  curlCount: number;
  curlTurn: 1 | -1;
}

export interface VariantLeafSpec {
  /** "stem", "crown", a main branch id or a subbranch id */
  on: string;
  station: number;
  /** absolute direction from the rational degree table */
  dir?: number;
  /** choose the rational direction pointing most nearly away from the foot */
  outward?: boolean;
}

export interface VineVariant {
  /** deterministic Halton iteration number; 0 is the original hand-set vine */
  iteration: number;
  stem: VariantStemStep[];
  crownRadius: number;
  crownArcs: number;
  branches: VariantBranch[];
  subBranches: VariantSubBranch[];
  leaves: VariantLeafSpec[];
  /** how many stations back from the volute end each berry sits (0 = end) */
  berryBack: Record<string, number>;
  /** short plain-text description for the desk readout */
  summary: string;
}

/** fixed ids of the five main branches, matching the labels in vine.ts */
export const MAIN_BRANCH_IDS = [
  "b-left-low",
  "b-right-low",
  "b-right-mid",
  "b-left-mid",
  "b-left-top",
] as const;

/**
 * Safe central-spine presets. The first group keeps the four base turns and varies
 * the curvature ratios (not a uniform scale: scaling by a constant disappears in
 * the fitted frame). The second group adds a fifth rational turn before the crown,
 * so the spine's curve count changes too. Every preset clears the clearance floor
 * with the reference branches.
 */
const STEM_RADIUS_SETS = [
  [400, 260, 220, 340],
  [260, 400, 220, 340],
  [500, 200, 160, 380],
  [180, 480, 280, 200],
  [300, 180, 420, 260],
  [480, 160, 300, 180],
  [200, 420, 160, 360],
  [260, 200, 380, 480],
  [440, 260, 160, 220],
];
const STEM_TURNS: Array<{ turnName: TurnName; turn: 1 | -1 }> = [
  { turnName: "c", turn: -1 },
  { turnName: "quarter", turn: 1 },
  { turnName: "a", turn: 1 },
  { turnName: "b", turn: -1 },
];
const EXTRA_STEM_TURNS: Array<{ turnName: TurnName; turn: 1 | -1; radius: number }> = [
  { turnName: "a", turn: 1, radius: 200 },
  { turnName: "c", turn: -1, radius: 240 },
  { turnName: "quarter", turn: 1, radius: 170 },
  { turnName: "b", turn: -1, radius: 220 },
  { turnName: "k", turn: 1, radius: 190 },
];
export const STEM_PRESETS: VariantStemStep[][] = [
  ...STEM_RADIUS_SETS.map((radii) => radii.map((radius, index) => ({ ...STEM_TURNS[index], radius }))),
  ...STEM_RADIUS_SETS.slice(0, EXTRA_STEM_TURNS.length).map((radii, index) => [
    ...radii.map((radius, turnIndex) => ({ ...STEM_TURNS[turnIndex], radius })),
    { ...EXTRA_STEM_TURNS[index] },
  ]),
];
export const CROWN_RADII = [130, 150, 170, 190];
export const CROWN_ARCS = [7, 8, 9, 10, 11, 12];
export const ROTATE_TABLE: TurnName[] = ["a", "b", "c", "b2"];
export const ARC_OFFSETS = [-20, -10, 0, 10, 20];
export const CURL_OFFSETS = [-20, -10, 0, 10, 20];
export const CURL_COUNTS = [5, 6, 7, 8, 9, 10, 11];
export const SUB_ARC_RADII = [40, 50, 60, 70, 80];
export const SUB_CURL_RADII = [30, 40, 50, 60, 65];
export const SUB_CURL_COUNTS = [4, 5, 6];
export const BERRY_BACK = [0, 1];

/** one branch's safe orientation choices: node position and turn of the stem tangent */
export interface BranchChoiceTable {
  nodes: number[];
  turns: Array<{ rotate: TurnName; rotateTurn: 1 | -1 }>;
}

/**
 * Measured safe orientation tables for the five main branches, one table per
 * branch slot in MAIN_BRANCH_IDS order. The first row of each table is the
 * original hand-set choice. Every entry clears the stroke clearance floor on the
 * reference spine; the gallery repair still tests combinations after the stem,
 * crown and other branches have moved.
 */
export const BRANCH_TABLES: BranchChoiceTable[] = [
  {
    // lower-left tendril
    nodes: [1, 2, 3, 4],
    turns: [
      { rotate: "b2", rotateTurn: 1 },
      { rotate: "b", rotateTurn: 1 },
      { rotate: "k", rotateTurn: -1 },
      { rotate: "quarter", rotateTurn: 1 },
    ],
  },
  {
    // lower-right tendril
    nodes: [1, 3],
    turns: [
      { rotate: "a", rotateTurn: -1 },
      { rotate: "c", rotateTurn: -1 },
      { rotate: "k", rotateTurn: -1 },
    ],
  },
  {
    // right-middle tendril
    nodes: [2, 3],
    turns: [
      { rotate: "b", rotateTurn: -1 },
      { rotate: "a", rotateTurn: -1 },
      { rotate: "c", rotateTurn: -1 },
      { rotate: "k", rotateTurn: -1 },
    ],
  },
  {
    // left-middle tendril
    nodes: [3],
    turns: [
      { rotate: "c", rotateTurn: 1 },
      { rotate: "a", rotateTurn: 1 },
      { rotate: "a", rotateTurn: -1 },
      { rotate: "b", rotateTurn: 1 },
      { rotate: "b", rotateTurn: -1 },
      { rotate: "c", rotateTurn: -1 },
      { rotate: "b2", rotateTurn: -1 },
      { rotate: "quarter", rotateTurn: 1 },
      { rotate: "quarter", rotateTurn: -1 },
    ],
  },
  {
    // top-left tendril
    nodes: [4, 2, 1],
    turns: [
      { rotate: "c", rotateTurn: 1 },
      { rotate: "a", rotateTurn: 1 },
      { rotate: "b", rotateTurn: 1 },
      { rotate: "b2", rotateTurn: 1 },
      { rotate: "quarter", rotateTurn: 1 },
    ],
  },
];
/** the twelve rational unit directions as whole-degree readouts */
export const LEAF_DEGREES = [0, 37, 53, 90, 127, 143, 180, -143, -127, -90, -53, -37];

/** the original vine's choices, kept exactly as iteration 0 */
export const BASE_VARIANT: VineVariant = {
  iteration: 0,
  stem: [
    { turnName: "c", turn: -1, radius: 400 },
    { turnName: "quarter", turn: 1, radius: 260 },
    { turnName: "a", turn: 1, radius: 220 },
    { turnName: "b", turn: -1, radius: 340 },
  ],
  crownRadius: 150,
  crownArcs: 10,
  branches: [
    {
      id: MAIN_BRANCH_IDS[0],
      node: 1,
      rotate: "b2",
      rotateTurn: 1,
      arcTurn: "c",
      arcTurnSign: -1,
      arcRadius: 130,
      curlRadius: 110,
      curlCount: 10,
      curlTurn: 1,
    },
    {
      id: MAIN_BRANCH_IDS[1],
      node: 1,
      rotate: "a",
      rotateTurn: -1,
      arcTurn: "c",
      arcTurnSign: -1,
      arcRadius: 90,
      curlRadius: 80,
      curlCount: 9,
      curlTurn: -1,
    },
    {
      id: MAIN_BRANCH_IDS[2],
      node: 2,
      rotate: "b",
      rotateTurn: -1,
      arcTurn: "a",
      arcTurnSign: -1,
      arcRadius: 130,
      curlRadius: 100,
      curlCount: 10,
      curlTurn: -1,
    },
    {
      id: MAIN_BRANCH_IDS[3],
      node: 3,
      rotate: "c",
      rotateTurn: 1,
      arcTurn: "b",
      arcTurnSign: -1,
      arcRadius: 90,
      curlRadius: 80,
      curlCount: 9,
      curlTurn: 1,
    },
    {
      id: MAIN_BRANCH_IDS[4],
      node: 4,
      rotate: "c",
      rotateTurn: 1,
      arcTurn: "c",
      arcTurnSign: -1,
      arcRadius: 80,
      curlRadius: 65,
      curlCount: 8,
      curlTurn: 1,
    },
  ],
  subBranches: [],
  leaves: [
    { on: "crown", station: 1, dir: 90 },
    { on: "b-right-mid", station: 1, dir: 90 },
    { on: "b-right-low", station: 1, dir: 37 },
    { on: "b-left-low", station: 1, dir: 0 },
    { on: "stem", station: 2, dir: -143 },
    { on: "stem", station: 3, dir: 53 },
  ],
  berryBack: {
    crown: 0,
    "b-left-low": 0,
    "b-right-low": 0,
    "b-right-mid": 0,
    "b-left-mid": 0,
    "b-left-top": 0,
  },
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

const PRIMES = firstPrimes(120);

/** the d-dimensional Halton point in [0, 1)^d for deterministic iteration index n */
export function haltonPoint(n: number, dims: number): number[] {
  const bases = PRIMES.slice(0, dims);
  if (bases.length < dims) throw new Error("haltonPoint needs more primes");
  return bases.map((base) => halton(n, base));
}

const choose = <T>(table: T[], value: number): T =>
  table[Math.min(table.length - 1, Math.max(0, Math.floor(value * table.length)))];

const sign = (value: number): 1 | -1 => (value < 0.5 ? -1 : 1);

const turnText = (name: TurnName, s: 1 | -1): string => `${name}${s === 1 ? "+" : "−"}`;

function branchSummary(branch: {
  rotate: TurnName;
  rotateTurn: 1 | -1;
  arcTurn: TurnName;
  arcTurnSign: 1 | -1;
  arcRadius: number;
  curlRadius: number;
  curlTurn: 1 | -1;
}): string {
  return `${turnText(branch.rotate, branch.rotateTurn)}/${turnText(branch.arcTurn, branch.arcTurnSign)} r${branch.arcRadius} c${branch.curlRadius}${branch.curlTurn === 1 ? "L" : "R"}`;
}

/** short description recomputed from any variant after repair */
export function summarizeVariant(variant: VineVariant): string {
  const totalArcs =
    variant.stem.length +
    variant.crownArcs +
    variant.branches.reduce((sum, branch) => sum + 1 + branch.curlCount, 0) +
    variant.subBranches.reduce((sum, sub) => sum + 1 + sub.curlCount, 0);
  const volutes = 1 + variant.branches.length + variant.subBranches.length;
  return (
    `iteration ${variant.iteration} · ${totalArcs} arcs · stem ${variant.stem.length} · ` +
    `branches ${variant.branches.length} · subbranches ${variant.subBranches.length} · ` +
    `leaves ${variant.leaves.length} · berries ${volutes} · ` +
    `${variant.branches.map(branchSummary).join(" · ")}`
  );
}

/**
 * Safe leaf options chosen by the deterministic variant. Each slot stays on its
 * own curve family, but offers several stations and exact rational axes so a
 * moved branch can still carry its leaf; the repair pass tries the remaining
 * options when the first placement touches another part.
 */
export const LEAF_OPTIONS: VariantLeafSpec[][] = [
  [
    { on: "crown", station: 1, dir: 90 },
    { on: "crown", station: 1, outward: true },
    { on: "crown", station: 2, dir: 0 },
    { on: "crown", station: 2, outward: true },
    { on: "crown", station: 3, dir: 180 },
  ],
  [
    { on: "b-right-mid", station: 1, dir: 90 },
    { on: "b-right-mid", station: 2, dir: 0 },
    { on: "b-right-mid", station: 2, outward: true },
    { on: "b-right-mid", station: 3, dir: -90 },
    { on: "b-right-mid", station: 1, outward: true },
  ],
  [
    { on: "b-right-low", station: 1, dir: 37 },
    { on: "b-right-low", station: 1, outward: true },
    { on: "b-right-low", station: 1, dir: 0 },
    { on: "b-right-low", station: 2, dir: -90 },
    { on: "b-right-low", station: 2, outward: true },
  ],
  [
    { on: "b-left-low", station: 1, dir: 0 },
    { on: "b-left-low", station: 2, dir: 90 },
    { on: "b-left-low", station: 3, dir: 180 },
    { on: "b-left-low", station: 1, outward: true },
    { on: "b-left-low", station: 2, dir: 0 },
    { on: "b-left-low", station: 2, outward: true },
  ],
  [
    { on: "stem", station: 2, dir: -143 },
    { on: "stem", station: 2, dir: 180 },
    { on: "stem", station: 2, dir: -90 },
    { on: "stem", station: 2, dir: 143 },
    { on: "stem", station: 3, dir: -90 },
  ],
  [
    { on: "stem", station: 3, dir: 53 },
    { on: "stem", station: 3, dir: -90 },
    { on: "stem", station: 3, dir: 180 },
    { on: "stem", station: 3, dir: 90 },
    { on: "stem", station: 2, dir: 180 },
  ],
];

/** every repair option for each leaf slot, used only when a close placement collides */
export const LEAF_REPAIR_OPTIONS: VariantLeafSpec[][] = [
  [...LEAF_OPTIONS[0], { on: "crown", station: 1, dir: 0 }, { on: "crown", station: 1, dir: 180 }],
  [
    ...LEAF_OPTIONS[1],
    { on: "b-right-mid", station: 2, dir: 180 },
    { on: "b-right-mid", station: 1, dir: -90 },
  ],
  [
    ...LEAF_OPTIONS[2],
    { on: "b-right-low", station: 1, dir: 90 },
    { on: "b-right-low", station: 1, dir: 180 },
  ],
  [...LEAF_OPTIONS[3], { on: "b-left-low", station: 1, dir: 90 }, { on: "b-left-low", station: 3, dir: 0 }],
  [...LEAF_OPTIONS[4], { on: "stem", station: 2, dir: 90 }, { on: "stem", station: 3, dir: 180 }],
  [...LEAF_OPTIONS[5], { on: "stem", station: 3, dir: 0 }, { on: "stem", station: 2, dir: -143 }],
];

/**
 * The deterministic desired variant for iteration n; n = 0 is the original vine.
 * The gallery's repair pass keeps only clear choices from this desired variant,
 * so risky changes (node shifts, side flips, curl flips, subbranches) appear only
 * when they still satisfy the clearance floor.
 */
export function variantFor(n: number): VineVariant {
  const iteration = Math.max(0, Math.round(Number.isFinite(n) ? n : 0));
  if (iteration === 0) return BASE_VARIANT;
  // Cycle the low Halton bases (2, 3, 5, 7, …) instead of using one high prime per
  // decision. With high primes the first iterations move through the decision space
  // in tiny steps, so nearby frames choose almost the same option. Each decision then
  // takes a rational phase shift on a 24-step circle (15° per step), stepped by 7 steps
  // (105°) so consecutive decisions land on distinct rational offsets. No irrational
  // constant is used; the 24 steps are whole fractions 1/24, 2/24, … 23/24.
  const smallBases = [2, 3, 5, 7, 11, 13, 17, 19];
  const phaseSteps = 24;
  const phaseStride = 7;
  const dims = Array.from({ length: 120 }, (_, index) => {
    const base = smallBases[index % smallBases.length];
    // the same base recurs every smallBases.length decisions, so count its slots and
    // step the 15° circle by phaseStride each time; 7 and 24 are coprime, so the
    // first 15 slots of a base all get different rational shifts.
    const slot = Math.floor(index / smallBases.length);
    const value = halton(iteration, base);
    const shift = (((slot + 1) * phaseStride) % phaseSteps) / phaseSteps;
    return (value + shift) % 1;
  });
  let cursor = 0;
  const next = (): number => dims[cursor++ % dims.length];

  // 1 · central spine: varied curvature ratios and a fourth/fifth arc count;
  // crown radius and curve count vary too
  const stem = STEM_PRESETS[Math.floor(next() * STEM_PRESETS.length)].map((step) => ({ ...step }));
  const crownRadius = choose(CROWN_RADII, next());
  const crownArcs = choose(CROWN_ARCS, next());

  // 2 · the five main branches: each slot chooses a safe node station, a safe turn
  // (side and angle) and a curl direction from its measured table; core arc/curl
  // sizes and curl counts vary too. The repair pass accepts only combinations that
  // still clear the floor, trying the table's remaining options if the first fails.
  const branches: VariantBranch[] = MAIN_BRANCH_IDS.map((id, index) => {
    const base = BASE_VARIANT.branches[index];
    const table = BRANCH_TABLES[index];
    const orientation = choose(table.turns, next());
    const node = Math.min(stem.length, choose(table.nodes, next()));
    return {
      ...base,
      node,
      rotate: orientation.rotate,
      rotateTurn: orientation.rotateTurn,
      arcRadius: Math.max(40, base.arcRadius + choose(ARC_OFFSETS, next())),
      curlRadius: Math.max(40, base.curlRadius + choose(CURL_OFFSETS, next())),
      curlCount: choose(CURL_COUNTS, next()),
      curlTurn: choose([base.curlTurn, base.curlTurn === 1 ? -1 : 1] as Array<1 | -1>, next()),
    };
  });

  // 3 · desired subbranch: a branch chosen from the main branches, at an interior
  // station strictly before its volute end
  const subCount = next() < 0.65 ? 1 : 0;
  const parentOrder = choose([0, 1, 3, 2], next());
  const subBranches: VariantSubBranch[] = [];
  for (let i = 0; i < subCount; i++) {
    const parent = branches[(parentOrder + i) % branches.length];
    const parentStation = Math.min(parent.curlCount, choose([2, 3], next()));
    subBranches.push({
      id: `sub-${i + 1}`,
      parent: parent.id,
      parentStation,
      rotate: choose(["a", "b", "c"], next()),
      rotateTurn: choose([-1, 1] as Array<1 | -1>, next()),
      arcTurn: parent.arcTurn,
      arcTurnSign: choose([-1, 1] as Array<1 | -1>, next()),
      arcRadius: choose(SUB_ARC_RADII, next()),
      curlRadius: choose(SUB_CURL_RADII, next()),
      curlCount: choose(SUB_CURL_COUNTS, next()),
      curlTurn: choose([-1, 1] as Array<1 | -1>, next()),
    });
  }

  // 4 · leaves: each of the six base slots picks a varied station/direction option
  const leaves: VariantLeafSpec[] = LEAF_OPTIONS.map((options) => ({ ...choose(options, next()) }));
  for (const sub of subBranches) {
    leaves.push({ on: sub.id, station: choose([1, 2], next()), outward: true });
  }

  // 5 · berry location: 0 or 1 station back from each volute end
  const berryBack: Record<string, number> = {};
  for (const id of ["crown", ...branches.map((branch) => branch.id), ...subBranches.map((sub) => sub.id)]) {
    berryBack[id] = choose(BERRY_BACK, next());
  }

  const variant: VineVariant = {
    iteration,
    stem,
    crownRadius,
    crownArcs,
    branches,
    subBranches,
    leaves,
    berryBack,
    summary: "",
  };
  variant.summary = summarizeVariant(variant);
  return variant;
}

/** clamp a stored variant index back to a non-negative integer */
export function normalizeVariant(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.round(n));
}
