/**
 * rotator-record.ts — a turned ring, from the page's copies to a saveable record.
 *
 * The desk standard is `state/DESK-STANDARD-int.md`; the name and uid rules are
 * the nonic lab's, imported rather than copied so there is one sanitizer and one
 * uid mint. Everything here is pure: no file, no database, no network. The route
 * `app/src/pages/api/rotator-lab.ts` writes the answer.
 *
 * A ring is not one polynomial, so the record says so plainly:
 *
 * - `path` / `branches` are the drawing — each copy sampled from its ten points;
 * - `params.rotator.rings` are the exact ten points of every copy, on the store
 *   grid, so a later reader can rebuild the turn without re-deriving it;
 * - `formula.plain` is the construction in words, and `centred` is null because a
 *   ring has no single centre form to print.
 */

import {
  nextUid,
  safeName,
  samplePath,
  STORE_PER_PX,
  toStore,
  type Point,
  type Taken,
} from "./nonic-record.ts";
import { TURN_LABEL, type Turn } from "./rotator.ts";

export type RotatorPlanInput = {
  /** One entry per copy: ten points, or twenty when two curves are chained. */
  rings: Point[][];
  /** The first curve's ten points; a pair is twenty and branches at 10. */
  splitAt: number;
  name: string;
  baseUid: string;
  baseName: string;
  secondUid?: string;
  secondName?: string;
  turn: Turn;
  place: boolean;
  translation: Point;
  exactPlacement: boolean;
  taken: Taken;
  uids: Set<string>;
};

export type RotatorPlan =
  | { ok: true; uid: string; name: string; record: { library: Record<string, unknown>; formula: Record<string, unknown> } }
  | { ok: false; status: number; error: string };

const SANE = 100_000;

const turnText = (turn: Turn): string =>
  turn === "quarter"
    ? "R(x, y) = (-y, x), a quarter turn: four copies close and the size is unchanged"
    : "R(x, y) = (x - y, x + y), a 45° expand: eight copies return the direction but are 16 times larger, so the ring is open";

export function planRotator(input: RotatorPlanInput): RotatorPlan {
  const {
    rings,
    splitAt,
    turn,
    name,
    baseUid,
    baseName,
    secondUid,
    secondName,
    place,
    translation,
    exactPlacement,
    taken,
    uids,
  } = input;

  if (!Array.isArray(rings) || rings.length < 1 || rings.length > 12) {
    return { ok: false, status: 400, error: "a ring needs between 1 and 12 copies" };
  }
  if (splitAt !== 10) {
    return { ok: false, status: 400, error: "the first curve is ten points; a pair is twenty" };
  }
  for (const ring of rings) {
    if (!Array.isArray(ring) || (ring.length !== 10 && ring.length !== 20)) {
      return { ok: false, status: 400, error: "every copy is ten points for one curve or twenty for two" };
    }
    if (ring.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > SANE || Math.abs(y) > SANE)) {
      return { ok: false, status: 400, error: "every point must be a finite number; a coordinate over 100,000 is refused" };
    }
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

  // the drawing: each part of each copy, sampled from its own ten points
  const branches: Point[][] = [];
  for (const ring of storeRings) {
    branches.push(samplePath(ring.slice(0, 10), 240));
    if (ring.length > 10) branches.push(samplePath(ring.slice(10), 240));
  }
  const path = branches.flat();

  const extent = [
    Math.min(...path.map((p) => p[0])),
    Math.min(...path.map((p) => p[1])),
    Math.max(...path.map((p) => p[0])),
    Math.max(...path.map((p) => p[1])),
  ];

  const bases = [{ uid: baseUid, name: baseName }];
  if (secondUid) bases.push({ uid: secondUid, name: secondName || secondUid });

  const note = `a ring of ${rings.length} ${TURN_LABEL[turn]} ${rings.length === 1 ? "copy" : "copies"} of ${baseName}${
    secondUid ? ` and ${secondName || secondUid}` : ""
  }; each copy is the exact turn of the one before`;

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
        format: "curve-lab.rotator/1",
        turn,
        copies: rings.length,
        place: place,
        translation: translation.map((value) => Math.round(value * STORE_PER_PX)),
        exactPlacement: exactPlacement,
        splitAt,
        extent,
        bases,
        rings: storeRings,
        sampled: true,
        source: "each copy is the exact turn of the one before; the path is sampled from its ten points",
      },
    },
    note,
  };

  const formula = {
    format: "curve-lab.rotator/1",
    plain: `ring of ${rings.length}: R^k(P(t)), k = 0..${rings.length - 1}, where ${turnText(turn)}; P is the nonic of ${
      baseName
    }${secondUid ? ` chained with ${secondName || secondUid}` : ""}`,
    centred: null,
    offset: ["0", "0"],
    origin: ["0", "0"],
    source: "rotator lab; a ring has no single polynomial",
  };

  return {
    ok: true,
    uid,
    name: chosen,
    record: {
      library,
      formula,
    },
  };
}
