/**
 * rotator-record.ts — a lettered chain, from the page's placed curves to a record.
 *
 * The desk standard is `state/DESK-STANDARD-int.md`; the name and uid rules are
 * the nonic lab's, imported rather than copied so there is one sanitizer and one
 * uid mint. Everything here is pure: no file, no database, no network. The route
 * `app/src/pages/api/rotator-lab.ts` writes the answer.
 *
 * A chain is not one polynomial, so the record says so plainly:
 *
 * - `path` / `branches` are the drawing — each placed curve sampled from its ten points;
 * - `params.rotator.rings` are the screen points of every placed curve, on the store grid;
 * - `params.rotator.latticeRings` are the same curves in the lattice's own basis
 *   (square (x, y), triangle (a, b)), so the exact turn can be re-checked;
 * - `params.rotator.chain` is the table: each row's uid, name, turn, mode, reverse
 *   and facing;
 * - `formula.plain` is the construction in words; `centred` is null because a chain
 *   has no single centre form to print.
 */

import { letterOf } from "./chain.ts";
import {
  nextUid,
  safeName,
  samplePath,
  STORE_PER_PX,
  toStore,
  type Point,
  type Taken,
} from "./nonic-record.ts";

export type ChainEntry = {
  uid: string;
  name: string;
  turn: number;
  mode: string;
  reverse: boolean;
  orientation: string;
};

export type RotatorPlanInput = {
  /** The placed curves as drawn, ten points each, one entry per repeat per row. */
  rings: Point[][];
  /** The same curves in the lattice basis; optional, kept when sent. */
  latticeRings?: Point[][];
  /** The table: one entry per row, in letter order. */
  chain: ChainEntry[];
  lattice: "square" | "triangle";
  repeats: number;
  angle: number;
  scale: number;
  closed: boolean;
  name: string;
  baseUid: string;
  baseName: string;
  taken: Taken;
  uids: Set<string>;
};

export type RotatorPlan =
  | {
      ok: true;
      uid: string;
      name: string;
      record: { library: Record<string, unknown>; formula: Record<string, unknown> };
    }
  | { ok: false; status: number; error: string };

const SANE = 100_000;
const MAX_RINGS = 96;

const MODES = ["expand", "contract", "stable"];

export function planRotator(input: RotatorPlanInput): RotatorPlan {
  const {
    rings,
    latticeRings,
    chain,
    lattice,
    repeats,
    angle,
    scale,
    closed,
    name,
    baseUid,
    baseName,
    taken,
    uids,
  } = input;

  if (!Array.isArray(rings) || rings.length < 1 || rings.length > MAX_RINGS) {
    return { ok: false, status: 400, error: `a chain needs between 1 and ${MAX_RINGS} placed curves` };
  }
  for (const ring of rings) {
    if (!Array.isArray(ring) || ring.length !== 10) {
      return { ok: false, status: 400, error: "every placed curve is ten points" };
    }
    if (ring.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > SANE || Math.abs(y) > SANE)) {
      return { ok: false, status: 400, error: "every point must be a finite number; a coordinate over 100,000 is refused" };
    }
  }
  if (!Array.isArray(chain) || chain.length < 1 || chain.length > 52) {
    return { ok: false, status: 400, error: "the table needs between 1 and 52 rows" };
  }
  if (rings.length % chain.length !== 0) {
    return { ok: false, status: 400, error: `the ${rings.length} placed curves do not divide into ${chain.length} rows` };
  }
  if (chain.some((entry) => !entry.uid || !entry.mode || !MODES.includes(entry.mode) || !Number.isFinite(Number(entry.turn)))) {
    return { ok: false, status: 400, error: "every row needs a curve, a turn and a mode" };
  }
  if (latticeRings && (!Array.isArray(latticeRings) || latticeRings.length !== rings.length)) {
    return { ok: false, status: 400, error: "the lattice points must be one set for every placed curve" };
  }
  if (latticeRings && latticeRings.some((ring) => ring.some(([x, y]) => !Number.isInteger(x) || !Number.isInteger(y)))) {
    return {
      ok: false,
      status: 400,
      error: "the lattice points are rational; a contract needs its expand — use the pair (the full step)",
    };
  }

  const chosen = safeName(name);
  if (!chosen) return { ok: false, status: 400, error: "a new curve needs a name; type one in the name box" };

  const owner = taken.get(chosen.toLowerCase());
  if (owner !== undefined) {
    const where = owner ? `${owner.uid} (${owner.name})` : "a desk row";
    return { ok: false, status: 409, error: `name "${chosen}" is already used by ${where}` };
  }
  if (uids.has(chosen)) {
    return { ok: false, status: 409, error: `"${chosen}" is a curve id; choose another name` };
  }

  const root = String(baseUid || "").trim() || "c-0001";
  const uid = nextUid(root, uids);
  const storeRings = rings.map(toStore);
  const storeLattice = latticeRings?.map(toStore);

  const branches: Point[][] = [];
  for (const ring of storeRings) branches.push(samplePath(ring, 240));
  const path = branches.flat();

  const extent = [
    Math.min(...path.map((p) => p[0])),
    Math.min(...path.map((p) => p[1])),
    Math.max(...path.map((p) => p[0])),
    Math.max(...path.map((p) => p[1])),
  ];

  const letters = chain.map((_entry, index) => letterOf(index));
  const construction = chain
    .map((entry, index) => `${letters[index]} ${entry.name} ${entry.turn}° ${entry.mode}${entry.reverse ? " (S/E reversed)" : ""}`)
    .join("; ");

  const note = `${lattice} chain of ${chain.length}: ${construction}; ${repeats} repeat${repeats === 1 ? "" : "s"} at ${angle.toFixed(3)}° and ×${scale.toFixed(4)}${
    closed ? ", closed" : ", open"
  }`;

  const library = {
    uid,
    name: chosen,
    family: "rotator",
    family_id: "rotator",
    kind: "path",
    path,
    branches,
    lists: ["rotator"],
    aliases: [],
    source: "rotator lab",
    auto_named: false,
    starred: false,
    candidate: false,
    importance: 0,
    widthPct: 1,
    plus: 2,
    minus: 0,
    profile: "bow",
    transform: {
      degrees: 0,
      matrix: [
        ["1", "0"],
        ["0", "1"],
      ],
      exact: true,
    },
    params: {
      parent: baseUid,
      parentName: baseName,
      variantOf: baseUid,
      rotator: {
        format: "curve-lab.rotator/2",
        lattice,
        repeats,
        angle,
        scale,
        closed,
        chain,
        extent,
        rings: storeRings,
        ...(storeLattice ? { latticeRings: storeLattice } : {}),
        sampled: true,
        source: "each curve is the exact turn of the chain; the path is sampled from its ten points",
      },
    },
    note,
  };

  const formula = {
    format: "curve-lab.rotator/2",
    plain: `chain of ${chain.length} on the ${lattice} lattice: ${construction}; ${repeats} repeat${
      repeats === 1 ? "" : "s"
    }, net ${angle.toFixed(3)}° and ×${scale.toFixed(4)}${closed ? ", closed" : ", open"}`,
    centred: null,
    offset: ["0", "0"],
    origin: ["0", "0"],
    source: "rotator lab; a chain has no single polynomial",
  };

  return { ok: true, uid, name: chosen, record: { library, formula } };
}
