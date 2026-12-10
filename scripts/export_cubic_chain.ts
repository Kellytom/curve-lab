// SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
// A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
// them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
/**
 * scripts/export_cubic_chain.ts — chosen figures as chains of cubics, for Inkscape.
 *
 * The pipeline the operator described (2026-12-08): keep both forms, convert the
 * curve to its exact Bézier, then divide and conquer — de Casteljau splits a span
 * exactly, a cubic matches its two ends and its two end tangents, and a span
 * whose proven error is too big is split and tried again. The exact curve is the
 * record; the cubics are the drawing; the worst error is printed.
 *
 * A figure is picked by the id it carries on /chebyshev-search/:
 *
 *   id        the figure                                     error reference
 *   t47       T4, T7                                          long side
 *   t35       T3, T5                                          long side
 *   mixed14   Fig. 14: station cubic × 7·U6                    long side
 *   14b       Fig. 14b: station quartic × 7·U6                 short side
 *   14c       Fig. 14c: asymmetric station cubic × 7·U6        short side
 *   14d       Fig. 14d: station cubic × 5·U4                   short side
 *   g3pair    T4,T7 joined to T6,T7 at the G3 station          short side, per curve
 *
 * The reference is declared per figure, because it changes the answer. On an
 * elongated curve a tolerance against the long side can pass while the short
 * side shows a visible wiggle: Fig. 14 is 43:1, so 0.010% of its long side is
 * 0.44% of its short side. The three earlier experiments keep the long-side
 * measure they were reported with; the figures the operator chose are judged
 * against the short side (their local feature).
 *
 * Usage:
 *
 *   node scripts/export_cubic_chain.ts                      # the chosen figures
 *   node scripts/export_cubic_chain.ts 14b 14c              # named figures
 *   node scripts/export_cubic_chain.ts --all                # every figure above
 *   node scripts/export_cubic_chain.ts --tol 14b=0.0005     # one figure's tolerance
 *   node scripts/export_cubic_chain.ts --tol 0.002          # this run's default
 *   node scripts/export_cubic_chain.ts --max-spans 40       # the cap, per chain
 *
 * Every figure writes out/chebyshev/<id>.svg and <id>.json, and the run refuses
 * to write anything when a chain is over the span cap or over its tolerance.
 * The SVG's long side is 100 mm; +y is up in the model and the flip happens once,
 * in the one group that holds every path.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bezierToPower, elevate, powerToBezier, qText } from "../app/src/lib/bezier-form.ts";
import { chebRows, solveG3 } from "../app/src/lib/chebyshev-joins.ts";
import { rationalSpiral, ZERO_HEIGHTS } from "../app/src/lib/zeta-spiral.ts";
import { doubleIntervals } from "../app/src/lib/double-curve.ts";
import {
  CURVES as EXP_CURVES,
  qAxis,
  speedCurve as expSpeedCurve,
  formulaText,
  numericCurve,
  crossings,
  polyAtD,
  type Curve as ExpCurve,
} from "../app/src/lib/exp-family.ts";
import {
  type Qa,
  q,
  qadd,
  qsub,
  qmul,
  qdiv,
  qneg,
  ZERO,
  ONE,
  num,
  rat,
  polyMul,
  polyAdd,
  polySub,
  polyDeriv,
  polyIntegral,
  evalQ,
  evalExact,
} from "../app/src/lib/exact-rational.ts";
import {
  parseQ,
  type RationalCurve,
  hybridCurve,
  walkerCurve,
  vaneCurve,
  twoVaneCurve,
  septicRows,
  solvedRows,
  rationalInterval,
  fitRational,
  sampleSegment,
  parameterAt,
  type FittedSpan,
} from "../app/src/lib/catalogue-family.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "out", "chebyshev");

/** T_n(t), exact, ascending */
const chebQ = (n: number): Qa[] => chebRows(n).map((v) => q(BigInt(v)));

/** ∏(t − r)·lead, ascending: the station form of a speed row */
const stationSpeed = (roots: Qa[], lead: Qa): Qa[] =>
  roots.reduce((p, r) => polyMul(p, [qneg(r), ONE]), [ONE]).map((c) => qmul(c, lead));

/** the PH curve of a speed pair: x = ∫(u² − v²), y = ∫2uv, constants zero */
const speedCurve = (u: Qa[], v: Qa[]): { xRows: Qa[]; yRows: Qa[] } => {
  const u2 = polyMul(u, u);
  const v2 = polyMul(v, v);
  const width = Math.max(u2.length, v2.length);
  const xp = Array.from({ length: width }, (_, i) => qsub(u2[i] ?? ZERO, v2[i] ?? ZERO));
  const yp = polyMul(u, v).map((c) => qmul(c, q(2n)));
  return { xRows: polyIntegral(xp), yRows: polyIntegral(yp) };
};

/** substitute t = a·u + b, exactly: the row on the Bézier's own interval u ∈ [0,1] */
const substitute = (rows: Qa[], a: Qa, b: Qa): Qa[] => {
  let res: Qa[] = [ZERO];
  for (let i = rows.length - 1; i >= 0; i--) {
    res = polyAdd(polyMul(res, [b, a]), [rows[i]]);
  }
  return res;
};

/** substitute t = 2u − 1: the Chebyshev box on the Bézier's own interval u ∈ [0,1] */
const onUnit = (rows: Qa[]): Qa[] => substitute(rows, q(2n), q(-1n));

// ---------------------------------------------------------------- the figures

type Pt = [number, number];

interface Placement {
  /** a rigid map: p′ = matrix·p + shift (rotation or reflection, never a scale) */
  matrix: [number, number, number, number];
  shift: Pt;
}

interface PieceSpec {
  name: string;
  xRows: Qa[];
  yRows: Qa[];
  formula: string;
  placement?: Placement;
  /** the exact formula as a rational function of t (the catalogue reconstruction) */
  rational?: RationalCurve;
  /** the parameter intervals, in t, that make the piece; default the whole circle */
  intervals?: Array<[number, number]>;
  /** a formula with cos/sin in it: sampled, never claimed exact */
  sampled?: { at: (t: number) => [number, number]; t0: number; t1: number };
  /** a stored drawing: the curve the record carries, fitted through its own points */
  polyline?: number[][];
  /** a trim: keep only this part of the unit parameter, exact in Bernstein space */
  subRange?: [number, number];
  tier?: "exact" | "fitted" | "sampled";
  /** which object of the record the chain was built from: the curve's own formula is "formula" */
  derivedFrom?: "formula" | "control" | "rows" | "drawing";
  /** what the formula IS: a polynomial, a ratio, stored controls, a sampled formula, a drawing */
  formulaKind?: "polynomial" | "rational" | "fit" | "sampled" | "drawing";
  /** the file's own account of how the chain was built, when the default wording would misname it */
  pipeline?: string[];
}

interface FigureSpec {
  id: string;
  /** the card's title; the panel's own name for a /exp/ figure */
  title?: string;
  /** the collection the card belongs to; "exp" is listed in its own group at the foot */
  collection?: "exp";
  /** show the title exactly as written, without the ledger's page numbering */
  fixedTitle?: boolean;
  /** the id this one copies or zooms; the card sits beside that one and carries [CZ] */
  copyOf?: string;
  zoom?: boolean;
  /** the span cap for this figure; 40 unless the curve needs a few more for 0.1% */
  maxSpans?: number;
  /** draw a square window of the curve, in model units, instead of the whole box */
  view?: { x: number; y: number; side: number };
  /** the rows' own interval: the Chebyshev box t ∈ [−1,1] (the default), a record's unit
      t ∈ [0,1] ("unit"), or any interval the panel draws, given as [lo, hi] */
  domain?: "unit" | [number, number];
  formula: { x: string; y: string; box: string };
  pieces: PieceSpec[];
  ref: "long" | "short";
  note?: string;
}

const CHOSEN = ["14b", "14c", "14d", "g3pair"];

const U6 = [q(-1n), ZERO, q(24n), ZERO, q(-80n), ZERO, q(64n)]; // U6(t)
const U4 = [q(1n), ZERO, q(-12n), ZERO, q(16n)]; // U4(t)
const times = (rows: Qa[], k: number): Qa[] => rows.map((c) => qmul(c, q(BigInt(k))));

const stationCubic = stationSpeed([rat(1, 6), rat(1, 2), rat(5, 6)], q(7n));

/** the two pieces of the G3 figure, placed as the page places them */
function g3Pair(): { pieces: PieceSpec[]; join: ReturnType<typeof solveG3> } {
  const join = solveG3(4, 7, 6, 7);
  if (!join) throw new Error("g3pair: no G3 solution for T4,T7 with T6,T7");
  const place = (name: string, a: number, b: number, t: number): PieceSpec => {
    const xRows = chebQ(a);
    const yRows = chebQ(b);
    const station: Pt = [evalQ(xRows, t), evalQ(yRows, t)];
    const dx = evalQ(polyDeriv(xRows), t);
    const dy = evalQ(polyDeriv(yRows), t);
    const rotation = -Math.atan2(dy, dx);
    const c = Math.cos(rotation);
    const s = Math.sin(rotation);
    // p′ = R·(p − station) = R·p + (−R·station)
    return {
      name,
      xRows,
      yRows,
      formula: `x = T${a}(t), y = T${b}(t)`,
      placement: {
        matrix: [c, -s, s, c],
        shift: [-(c * station[0] - s * station[1]), -(s * station[0] + c * station[1])],
      },
    };
  };
  return {
    pieces: [place("T4, T7", 4, 7, join.t1), place("T6, T7", 6, 7, join.t2)],
    join,
  };
}

// a catalogue record's own speed rows, integrated exactly on its unit t ∈ [0,1]
interface RegistryRow {
  uid: string;
  name?: string;
  speedX?: number[];
  speedY?: number[];
  family?: string;
  params?: string | Record<string, unknown> | null;
  definition?: Record<string, unknown> | null;
  formula?: Record<string, string> | null;
  [key: string]: unknown;
}
/** the printed position formulae of the 40 picks: x(t), y(t) as written, t ∈ [0,1] */
interface PrintedFormula {
  name: string;
  x: string[];
  y: string[];
  origin: [string, string];
  x_text: string;
  y_text: string;
}
const PRINTS: PrintedFormula[] = (() => {
  try {
    return JSON.parse(readFileSync(path.join(root, "workbench/picks-formulae.json"), "utf8")).curves ?? [];
  } catch {
    return [];
  }
})();

/** every record's printed formula, as the database export writes it */
interface DataRow {
  uid: string;
  name?: string;
  formula?: { plain?: string } | null;
}
const DATA_ROWS: DataRow[] = (() => {
  try {
    return JSON.parse(readFileSync(path.join(root, "data", "curves.json"), "utf8")).rows ?? [];
  } catch {
    return [];
  }
})();

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const superscriptValue = (text: string): number =>
  [...text].reduce((n, ch) => n * 10 + SUPERSCRIPTS.indexOf(ch), 0);

/**
 * "x(t) = −24t + 230t² − 3196/3t³" → exact ascending coefficients, or null when the text is not a
 * polynomial in t (a family formula such as "x = C(t)^1 · P" is not, and keeps its own builder).
 */
function parsePolynomialText(text: string): Qa[] | null {
  const body = String(text).replace(/^\s*[xy]\(t\)\s*=\s*/, "").replace(/[−–]/g, "-").replace(/\s+/g, "").trim();
  if (!body) return null;
  if (/[A-Za-z]/.test(body.replace(/t/g, ""))) return null;
  const tokens = body.match(/[+-]?[^+-]+/g);
  if (!tokens) return null;
  const terms: Array<[number, Qa]> = [];
  for (const token of tokens) {
    const sign = token.startsWith("-") ? -1 : 1;
    const body2 = token.replace(/^[+-]/, "");
    const m = body2.match(/^(?:(\d+(?:\/\d+)?))?t(?:\^?([0-9]+|[⁰¹²³⁴⁵⁶⁷⁸⁹]+))?$/);
    if (!m) return null;
    const coef = m[1] ? parseQ(m[1]) : ONE;
    const exp = m[2] ? (/^[0-9]+$/.test(m[2]) ? Number(m[2]) : superscriptValue(m[2])) : 1;
    if (!Number.isFinite(exp) || exp < 0 || exp > 40) return null;
    terms.push([exp, sign === -1 ? qneg(coef) : coef]);
  }
  const degree = Math.max(...terms.map(([e]) => e));
  const rows = Array.from({ length: degree + 1 }, () => ZERO);
  for (const [exp, coef] of terms) rows[exp] = qadd(rows[exp], coef);
  return rows;
}

/** does the record's own speed pair integrate exactly to the printed position formula? */
function rowsIntegrateTo(uid: string, x: Qa[], y: Qa[]): boolean {
  const row = REGISTRY.find((r) => r.uid === uid);
  if (!row || !Array.isArray(row.speedX) || !Array.isArray(row.speedY) || !row.speedX.length) return true;
  const u = row.speedX.map(exact);
  const v = row.speedY.map(exact);
  const sq = (a: Qa[]) => polyMul(a, a);
  const xi = polyIntegral(polySub(sq(u), sq(v)));
  const yi = polyIntegral(polyMul(u, v).map((c) => qmul(c, q(2n))));
  const same = (a: Qa[], b: Qa[]) => {
    const n = Math.max(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const left = a[i] ?? ZERO;
      const right = b[i] ?? ZERO;
      if (left.n !== right.n || left.d !== right.d) return false;
    }
    return true;
  };
  return same(xi, x) && same(yi, y);
}

/** the record's printed x(t), y(t) from data/curves.json, parsed exactly; null when not polynomial */
function printedPolynomial(uid: string): { x: Qa[]; y: Qa[]; text: string } | null {
  const plain = DATA_ROWS.find((r) => r.uid === uid)?.formula?.plain;
  if (!plain) return null;
  const halves = plain.split(";");
  if (halves.length !== 2) return null;
  const x = parsePolynomialText(halves[0]);
  const y = parsePolynomialText(halves[1]);
  if (!x || !y) return null;
  return { x, y, text: plain };
}

/** uid → the printed formula that is that record's curve; made once, by exact shape */
const FORMULA_LINKS: Array<{ uid: string; name: string; pick: string }> = (() => {
  try {
    return JSON.parse(readFileSync(path.join(root, "workbench/pick-formula-uids.json"), "utf8")).links ?? [];
  } catch {
    return [];
  }
})();

/** the record's printed formula, by the checked link; null when it has none */
function printedFor(row: RegistryRow): PrintedFormula | null {
  const link = FORMULA_LINKS.find((l) => l.uid === row.uid);
  if (!link) return null;
  const hits = PRINTS.filter((p) => p.name === link.pick);
  return hits.length === 1 ? hits[0] : null;
}

const REGISTRY: RegistryRow[] = (() => {
  try {
    return JSON.parse(readFileSync(path.join(root, "workbench/curve-registry.json"), "utf8")).curves ?? [];
  } catch {
    return [];
  }
})();
const exact = (v: number): Qa =>
  Number.isInteger(v) ? q(BigInt(v)) : q(BigInt(Math.round(v * 1e12)), 1000000000000n);

/** the record's own events: roots of x', y', x−y, x+y, in its unit t */
function eventCuts(xRows: Qa[], yRows: Qa[]): number[] {
  const rootsOf = (rows: Qa[]): number[] => {
    const f = (t: number): number => rows.reduceRight((s, c) => s * t + num(c), 0);
    const out: number[] = [];
    let prev = f(1e-6);
    for (let i = 1; i <= 3000; i++) {
      const t = 1e-6 + (1 - 2e-6) * (i / 3000);
      const now = f(t);
      if (Number.isFinite(prev) && Number.isFinite(now) && prev * now < 0) {
        let a = t - 1 / 3000;
        let b = t;
        for (let k = 0; k < 44; k++) {
          const m = (a + b) / 2;
          if (f(a) * f(m) <= 0) b = m;
          else a = m;
        }
        out.push((a + b) / 2);
      }
      prev = now;
    }
    return out;
  };
  const raw = [
    ...rootsOf(polyDeriv(xRows)),
    ...rootsOf(polyDeriv(yRows)),
    ...rootsOf(polySub(xRows, yRows)),
    ...rootsOf(polyAdd(xRows, yRows)),
  ]
    .filter((t) => t > 0.002 && t < 0.998)
    .sort((a, b) => a - b);
  return raw.filter((t, i) => i === 0 || t - raw[i - 1] > 0.003);
}

/** a record that holds its exact control points: the formula in the Bernstein basis */
function controlPointSpec(
  uid: string,
  row: { name?: string } & Record<string, unknown>,
): FigureSpec | null {
  const stored = (row as { params?: unknown }).params;
  if (!stored) return null;
  try {
    const params = typeof stored === "string" ? JSON.parse(stored) : stored;
    const set =
      (params as Record<string, { points?: number[][] }>)?.nonic?.points ??
      (params as Record<string, { points?: number[][] }>)?.quintic?.points ??
      (params as { points?: number[][] })?.points;
    const pts = set as number[][] | undefined;
    if (!Array.isArray(pts) || pts.length < 2 || !Array.isArray(pts[0])) return null;
    const bx = pts.map((pt) => exact(pt[0]));
    const by = pts.map((pt) => exact(pt[1]));
    const xRows = bezierToPower(bx);
    const yRows = bezierToPower(by);
    return {
      id: uid,
      cuts: eventCuts(xRows, yRows),
      formula: {
        x: `x = the record's ${pts.length}-point Bezier x-controls, exact`,
        y: `y = the record's ${pts.length}-point Bezier y-controls, exact`,
        box: "the stored Bernstein control points; t ∈ [0,1]",
      },
      pieces: [
        {
          name: row.name ?? uid,
          xRows,
          yRows,
          formula: "the stored control points, subdivided to cubics",
          derivedFrom: "control",
          formulaKind: "polynomial",
        },
      ],
      ref: "short",
      domain: "unit",
    };
  } catch {
    return null;
  }
}

function registrySpec(uid: string): FigureSpec | null {
  const row = REGISTRY.find((r) => r.uid === uid);
  if (!row) return null;
  if (!Array.isArray(row.speedX) || !Array.isArray(row.speedY) || row.speedX.every((v) => !v)) {
    return controlPointSpec(uid, row as unknown as { name?: string } & Record<string, unknown>);
  }
  // The original formula first. A record whose curve is printed (workbench/picks-formulae.json:
  // x(t), y(t), origin, t ∈ [0,1]) is built from that, never from its derivative. The operator,
  // 2026-12-08: "keep to the original formulae, not integrals or speed curves unless there is no
  // other way". Only a record with no printed formula is integrated, and the warning says so.
  // 1. the record's own printed formula (data/curves.json), parsed exactly
  const printedText = printedPolynomial(uid);
  if (printedText) {
    const cutParams0 = (row.params && typeof row.params === "object" ? (row.params as Record<string, any>).cut : null) as
      | { mode?: string; from?: string; to?: string }
      | null;
    let subRange0: [number, number] | undefined;
    let box = "t ∈ [0,1]; the record's printed formula";
    if (cutParams0 && cutParams0.mode === "trim" && cutParams0.from && cutParams0.to) {
      subRange0 = [num(parseQ(cutParams0.from)), num(parseQ(cutParams0.to))];
      box = `t ∈ [${cutParams0.from}, ${cutParams0.to}]; the printed formula, trimmed`;
    }
    // a trim is a zoom of its parent, and a full 0..1 trim is the same curve re-saved, not a
    // copy (operator, 2026-12-08: "c-0057b is full not CZ"). A re-export must keep both fields.
    const shortened0 = Boolean(subRange0 && !(subRange0[0] === 0 && subRange0[1] === 1));
    const copyOf0 = shortened0 && cutParams0 && "of" in cutParams0 ? String((cutParams0 as { of?: string }).of ?? "") : undefined;
    const halves = printedText.text.split(";");
    // A fit is a record whose rows do not integrate to its printed formula — measured exactly,
    // not judged by a decimal or a name. 37 of the 40 row curves agree; the involute, the Euler
    // spiral and the log spiral do not, and they are the fits (redo.md R7, corrected 2026-12-08).
    const fitted = !rowsIntegrateTo(uid, printedText.x, printedText.y);
    return {
      id: uid,
      zoom: shortened0,
      copyOf: copyOf0 || undefined,
      cuts: [],
      formula: { x: halves[0].trim(), y: halves[1].trim(), box },
      pieces: [
        {
          name: row.name ?? uid,
          xRows: printedText.x,
          yRows: printedText.y,
          formula: "x(t) and y(t) as printed, converted to Bernstein exactly",
          subRange: subRange0,
          derivedFrom: "formula",
          tier: fitted ? "fitted" : "exact",
          formulaKind: fitted ? "fit" : "polynomial",
        },
      ],
      ref: "short",
      domain: "unit",
      note: fitted
        ? "a fitted curve: its formula is a measured fit, not an exact construction; the chain follows the printed formula"
        : "built from the record's printed formula, not from its stored speed rows",
    };
  }

  const printed = printedFor(row);
  if (printed) {
    const px = printed.x.map((c) => parseQ(c));
    const py = printed.y.map((c) => parseQ(c));
    const cutParams = (row.params && typeof row.params === "object" ? (row.params as Record<string, any>).cut : null) as
      | { mode?: string; from?: string; to?: string }
      | null;
    let boxText = "t ∈ [0,1]; the printed position formula";
    let subRangeP: [number, number] | undefined;
    if (cutParams && cutParams.mode === "trim" && cutParams.from && cutParams.to) {
      subRangeP = [num(parseQ(cutParams.from)), num(parseQ(cutParams.to))];
      boxText = `t ∈ [${cutParams.from}, ${cutParams.to}]; the printed formula, trimmed`;
    }
    const shortenedP = Boolean(subRangeP && !(subRangeP[0] === 0 && subRangeP[1] === 1));
    const copyOfP = shortenedP && cutParams && "of" in cutParams ? String((cutParams as { of?: string }).of ?? "") : undefined;
    return {
      id: uid,
      copyOf: copyOfP || undefined,
      zoom: shortenedP,
      cuts: [],
      formula: {
        x: printed.x_text,
        y: printed.y_text,
        box: `${boxText} (redo.md, workbench/picks-formulae.json)`,
      },
      pieces: [
        {
          name: row.name ?? uid,
          xRows: px,
          yRows: py,
          formula: "x(t) and y(t) as printed, converted to Bernstein exactly",
          subRange: subRangeP,
          derivedFrom: "formula",
        },
      ],
      ref: "short",
      domain: "unit",
      note: "built from the curve's own printed formula, not from its stored speed rows",
    };
  }

  // Refuse to integrate when a formula is written down and we failed to read it: that is exactly
  // the fault that cost this project two rebuilds. A family formula (C(t)^p, a ratio) is expected;
  // a polynomial formula that did not parse is not.
  const printedTextAny = DATA_ROWS.find((r) => r.uid === uid)?.formula?.plain ?? "";
  if (printedTextAny && /^\s*[xy]\(t\)\s*=/.test(printedTextAny)) {
    throw new Error(`${uid}: a printed polynomial formula exists but did not parse; refusing to integrate the rows`);
  }
  const u = row.speedX.map(exact);
  const v = row.speedY.map(exact);
  const c = speedCurve(u, v);
  // the cut rule: the curve's own events, all roots in its unit t
  const rootsOf = (rows: Qa[]): number[] => {
    const f = (t: number): number => rows.reduceRight((s, c) => s * t + num(c), 0);
    const out: number[] = [];
    const N = 3000;
    let prev = f(1e-6);
    for (let i = 1; i <= N; i++) {
      const t = 1e-6 + (1 - 2e-6) * (i / N);
      const now = f(t);
      if (Number.isFinite(prev) && Number.isFinite(now) && prev * now < 0) {
        let a = t - 1 / N;
        let b = t;
        for (let k = 0; k < 44; k++) {
          const m = (a + b) / 2;
          if (f(a) * f(m) <= 0) b = m;
          else a = m;
        }
        out.push((a + b) / 2);
      }
      prev = now;
    }
    return out;
  };
  const xRows = c.xRows;
  const yRows = c.yRows;
  const raw = [
    ...rootsOf(polyDeriv(xRows)),
    ...rootsOf(polyDeriv(yRows)),
    ...rootsOf(u),
    ...rootsOf(v),
    ...rootsOf(polySub(xRows, yRows)),
    ...rootsOf(polyAdd(xRows, yRows)),
  ].filter((t) => t > 0.002 && t < 0.998).sort((a, b) => a - b);
  // two events that land within 0.3% of t are one cut
  const cuts = raw.filter((t, i) => i === 0 || t - raw[i - 1] > 0.003);

  const cut = (row.params && typeof row.params === "object" ? (row.params as Record<string, unknown>).cut : null) as
    | { mode?: string; from?: string; to?: string; share?: number }
    | null;
  let subRange: [number, number] | undefined;
  let cutText = "the record's speed rows; t ∈ [0,1]";
  let copyOf: string | undefined;
  let zoom = false;
  if (cut && cut.mode === "trim" && cut.from && cut.to) {
    subRange = [num(parseQ(cut.from)), num(parseQ(cut.to))];
    cutText = `the record's speed rows, trimmed to t ∈ [${cut.from}, ${cut.to}]`;
    zoom = !(num(parseQ(String(cut.from))) === 0 && num(parseQ(String(cut.to))) === 1);
    // a full 0..1 trim is the same curve re-saved, not a zoom of it (the operator, 2026-12-08:
    // "lace-heart-drop-1-full (c-0057b) is full not CZ")
    copyOf = zoom ? String(cut.of ?? "") : undefined;
  }
  return {
    id: uid,
    copyOf,
    zoom,
    cuts,
    formula: {
      x: `x = ∫(u² − v²)dt, u = ${row.speedX.map((n) => String(n)).join(", ")}`,
      y: `y = ∫2uv dt, v = ${row.speedY.map((n) => String(n)).join(", ")}`,
      box: cutText,
    },
    pieces: [
      {
        name: row.name ?? uid,
        xRows: c.xRows,
        yRows: c.yRows,
        formula: subRange ? `x′ and y′ as the record stores them, trimmed to t ∈ [${cut!.from}, ${cut!.to}]` : "x′ and y′ as the record stores them",
        subRange,
        // the record stores a derivative; the curve is its integral. Named so a reader can tell.
        derivedFrom: "rows",
        formulaKind: "polynomial",
      },
    ],
    ref: "short",
    domain: "unit",
  };
}

const g3 = g3Pair();

// ---------------------------------------------------------------- the 49 catalogue curves

/**
 * The chosen curves whose formula is not a row pair: a hybrid of the rational circle and
 * its double, a walker map, a mobile, or one of the two solved polynomial families.
 *
 * The operator, 2026-12-08: "let me know once you have constructed cubic beziers for all
 * the chosen curves". The formula is the record; the path in the registry is its product.
 */
interface WonkieRecord {
  id: string;
  parentName?: string;
  half?: string;
  points?: number[][];
}
const WONKIES: WonkieRecord[] = (() => {
  try {
    return JSON.parse(readFileSync(path.join(root, "workbench/wonkies.json"), "utf8")).wonkies ?? [];
  } catch {
    return [];
  }
})();


function polynomialText(prefix: string, rows: Qa[]): string {
  const parts: string[] = [];
  rows.forEach((c, k) => {
    if (c.n === 0n) return;
    const coef = qText(c);
    const term = k === 0 ? "" : k === 1 ? "t" : `t^${k}`;
    const body = k === 0 ? coef : `${coef === "1" ? "" : coef === "-1" ? "−" : `${coef}·`}${term}`;
    parts.push((parts.length && !/^[-−]/.test(body) ? "+ " : "") + body);
  });
  return `${prefix} = ${parts.join(" ") || "0"}`;
}

function catalogueSpec(uid: string): FigureSpec | null {
  const row = REGISTRY.find((r) => r.uid === uid);
  if (!row) return null;
  const name = row.name ?? uid;
  const params = typeof row.params === "string" ? JSON.parse(row.params) : (row.params ?? null);

  // ---- a gothic arch from its parent's formula: the arm on [0, 0.5 − share/2], then that arm
  // mirrored in the vertical line through the apex. The formula is the record; the stored drawing
  // is a product of it (operator, 2026-12-08: "the formulae are right there. just use the formulae").
  if (params && params.cut && String(params.cut.mode) === "gothic") {
    const cut = params.cut as { of?: string; ofName?: string; share?: number; axis?: string; apexAngle?: number };
    const parent = REGISTRY.find((r) => r.uid === cut.of);
    const parentPrinted = parent ? printedPolynomial(parent.uid) : null;
    if (parentPrinted) {
      const share = Number(cut.share ?? 0.1);
      const tCut = 0.5 - share / 2;
      const apexX = evalQ(parentPrinted.x, tCut);
      const apexY = evalQ(parentPrinted.y, tCut);
      return {
        id: uid,
        formula: {
          x: `x(t) = ${parentPrinted.text.split(";")[0].trim()}, the arm on t ∈ [0, ${tCut.toFixed(4)}], mirrored in x = ${Number(apexX.toFixed(6))}`,
          y: parentPrinted.text.split(";")[1]?.trim() ?? "y(t) as printed",
          box: `cut ${(100 * share).toFixed(0)}% each side of the middle, ${cut.axis ?? "vertical"} mirror, apex ${Number(cut.apexAngle ?? 0).toFixed(1)}°; the parent's printed formula`,
        },
        ref: "short",
        maxSpans: 200,
        pieces: [
          {
            name: `${name} — the arm`,
            xRows: parentPrinted.x,
            yRows: parentPrinted.y,
            subRange: [0, tCut],
            formula: `the parent's formula on t ∈ [0, ${tCut.toFixed(4)}]`,
            tier: "exact",
            derivedFrom: "formula",
            formulaKind: "polynomial",
          },
          {
            name: `${name} — the arm mirrored in the apex`,
            xRows: parentPrinted.x,
            yRows: parentPrinted.y,
            subRange: [0, tCut],
            placement: { matrix: [-1, 0, 0, 1], shift: [2 * apexX, 0] },
            formula: `the same arm reflected in x = ${Number(apexX.toFixed(6))}`,
            tier: "exact",
            derivedFrom: "formula",
            formulaKind: "polynomial",
          },
        ],
        note: `the gothic arch: one arm of ${cut.ofName ?? cut.of} and its mirror at the apex (y = ${Number(apexY.toFixed(6))} on the arm's end); built from the parent's formula, not its drawing.`,
      };
    }
  }
  if (params && params.cut && String(params.cut.mode) === "gothic" && Array.isArray(row.path)) {
    const cut = params.cut as { ofName?: string; share?: number; axis?: string; apexAngle?: number };
    return {
      id: uid,
      formula: {
        x: `x = the gothic arch on ${cut.ofName ?? "its parent"}`,
        y: `y = one arm, cut at the middle and mirrored in the apex`,
        box: `cut ${(100 * Number(cut.share ?? 0.1)).toFixed(0)}% each side of the middle, ${cut.axis ?? "vertical"} mirror, apex ${Number(cut.apexAngle ?? 0).toFixed(1)}°; t over the parent's stations`,
      },
      ref: "short",
      maxSpans: 700,
      pieces: [
        {
          name,
          xRows: [],
          yRows: [],
          polyline: row.path as number[][],
          formula: "the record's gothic drawing, station by station",
          tier: "sampled",
          derivedFrom: "drawing",
          formulaKind: "drawing",
        },
      ],
      note: "the arch is the parent's arm mirrored at the cut, so it is not the parent's formula; the chain passes through every stored station (centripetal Catmull-Rom between them).",
    };
  }

  // ---- the hybrid family and its double
  if (params && (params.kind === "hybrid" || params.kind === "double")) {
    const p = Number(params.p);
    const qn = Number(params.q);
    const block = String(params.block);
    if (!Number.isInteger(p) || !Number.isInteger(qn) || !BLOCK_NAMES.includes(block)) return null;
    const curve = hybridCurve(p, qn, block);
    const middle = String((row.formula as Record<string, string> | null)?.middle ?? "");
    if (params.kind === "hybrid") {
      return {
        id: uid,
        formula: curve.formula,
        ref: "short",
        pieces: [
          {
            name,
            xRows: [],
            yRows: [],
            rational: curve,
            formula: `${curve.formula.x}, ${curve.formula.y}, ${middle}; t over the whole circle`,
            tier: "fitted",
            derivedFrom: "formula",
            formulaKind: "rational",
          },
        ],
        note: `${middle || "the hybrid of the rational circle"}. The curve is a rational function of t; the cubic chain is a fit with a measured error.`,
      };
    }
    const cuts = (params.cuts as Array<{ t: number }>).map((c) => Number(c.t)).sort((a, b) => a - b);
    const [t0, t1] = [cuts[0], cuts[cuts.length - 1]];
    // The formula is the record: a double is the named half of the hybrid, cut between its two
    // t values, then that half mirrored in y = x. The stored path is a product and does not lie on
    // this arc (measured 4.5–25% away), so the path is the fault — the chain follows the formula
    // (operator, 2026-12-08: "the formulae are right there. just use the formulae").
    const half = String(params.half ?? "");
    const intervals = doubleIntervals(curve, t0, t1, half);
    const mirrored: Array<[number, number]> = [...intervals].reverse().map(([a, b]) => [b, a]);
    return {
      id: uid,
      formula: curve.formula,
      ref: "short",
      pieces: [
        {
          name: `${name} — the ${half} half`,
          xRows: [],
          yRows: [],
          rational: curve,
          intervals,
          formula: `${curve.formula.x}, ${curve.formula.y}, ${middle}; the ${half} half between t = ${t0} and t = ${t1}, through t = ∞`,
          tier: "fitted",
          derivedFrom: "formula",
          formulaKind: "rational",
        },
        {
          name: `${name} — that half mirrored in y = x`,
          xRows: [],
          yRows: [],
          rational: curve,
          intervals: mirrored,
          placement: { matrix: [0, 1, 1, 0], shift: [0, 0] },
          formula: "the same half, mirrored in the line y = x and walked back",
          tier: "fitted",
          derivedFrom: "formula",
          formulaKind: "rational",
        },
      ],
      note: `${middle}. The double is the ${half} half between t = ${t0} and t = ${t1} and its mirror in y = x. The stored path is re-drawn from this formula (2026-12-08), so the plate, the figure and this chain are the same curve.`,
    };
  }

  // ---- the septic and solved-crossing families: exact polynomial rows on t ∈ [−1,1]
  const definition = row.definition as Record<string, unknown> | null;
  if (definition && definition.family === "septic") {
    const spec = definition.spec as Record<string, string>;
    const { xRows, yRows } = septicRows(spec);
    return {
      id: uid,
      formula: { x: polynomialText("x", xRows), y: polynomialText("y", yRows), box: "the septic family; t ∈ [−1,1]" },
      ref: "short",
      pieces: [{ name, xRows, yRows, formula: "x = Q − P, y = Q + P with P and Q the family's own polynomials", tier: "exact", derivedFrom: "formula", formulaKind: "polynomial" }],
    };
  }
  if (definition && definition.family === "solved-crossings") {
    const { xRows, yRows } = solvedRows(definition as { coefficients: Record<string, string> });
    return {
      id: uid,
      formula: { x: polynomialText("x", xRows), y: polynomialText("y", yRows), box: "the solved-crossing family; t ∈ [−1,1]" },
      ref: "short",
      pieces: [{ name, xRows, yRows, formula: "x = Q − P, y = Q + P with the crossing's own coefficients", tier: "exact", derivedFrom: "formula", formulaKind: "polynomial" }],
    };
  }

  // ---- the mobiles
  if (definition && definition.family === "mobile-exact") {
    const vanes = (definition.vanes as Array<[string, number, string]>).map(([amplitude, rate, tilt]) => ({
      amplitude: String(amplitude),
      rate: Number(rate),
      tilt: String(tilt),
    }));
    const curve = vaneCurve(vanes);
    return {
      id: uid,
      formula: curve.formula,
      ref: "short",
      pieces: [
        {
          name,
          xRows: [],
          yRows: [],
          rational: curve,
          intervals: [[-1, 1]],
          formula: `${curve.formula.x}, ${curve.formula.y}; t ∈ [−1,1], the interval the generator sampled`,
          tier: "fitted",
          derivedFrom: "formula",
        },
      ],
      note: "each vane is a rational rotation of the rational circle; the curve is a ratio of polynomials and the cubic chain is a fit.",
    };
  }
  if (row.family === "mobile-k3" && name === "mobile-k3-equal") {
    // P(t) = cos t + cos(8t/3), sin t + sin(8t/3) over one base lap; the endpoint is
    // (−√3/2 in y), so this curve is sampled, never exact.
    const at = (t: number): [number, number] => [Math.cos(t) + Math.cos((8 * t) / 3), Math.sin(t) + Math.sin((8 * t) / 3)];
    return {
      id: uid,
      formula: {
        x: "x = cos(t) + cos(8t/3)",
        y: "y = sin(t) + sin(8t/3)",
        box: "one base lap t ∈ [0, 2π]; the endpoint is irrational, so the curve is sampled",
      },
      ref: "short",
      pieces: [{ name, xRows: [], yRows: [], sampled: { at, t0: 0, t1: 2 * Math.PI }, formula: "P(t) = (cos t, sin t) + (cos 8t/3, sin 8t/3)", tier: "sampled", derivedFrom: "formula", formulaKind: "sampled" }],
      note: "sampled: the formula contains cos and sin, and the lap's endpoint is irrational (−√3/2). The chain is a fit to the formula, not to the stored points.",
    };
  }

  // ---- the walker maps
  if (row.family === "lens" || row.family === "four-fold") {
    const curve = walkerCurve(row.family === "lens" ? "lens" : "four-fold");
    return {
      id: uid,
      formula: curve.formula,
      ref: "short",
      pieces: [{ name, xRows: [], yRows: [], rational: curve, formula: `${curve.formula.x}, ${curve.formula.y}; t over the whole circle`, tier: "fitted", derivedFrom: "formula", formulaKind: "rational" }],
      note: "the image of the rational circle under a whole-number map; the cubic chain is a fit.",
    };
  }

  return null;
}

const BLOCK_NAMES = ["quadratic", "cubic", "quintic-central", "quintic-all-four", "cubic-and-quintic", "every-term"];

const FIGURES: FigureSpec[] = [
  {
    id: "t47",
    formula: { x: "x = T4(2u−1)", y: "y = T7(2u−1)", box: "u ∈ [0,1] = the Chebyshev box t ∈ [−1,1]" },
    pieces: [{ name: "T4, T7", xRows: chebQ(4), yRows: chebQ(7), formula: "x = T4(t), y = T7(t)" }],
    ref: "long",
  },
  {
    id: "t35",
    formula: { x: "x = T3(2u−1)", y: "y = T5(2u−1)", box: "u ∈ [0,1] = the Chebyshev box t ∈ [−1,1]" },
    pieces: [{ name: "T3, T5", xRows: chebQ(3), yRows: chebQ(5), formula: "x = T3(t), y = T5(t)" }],
    ref: "long",
  },
  {
    id: "mixed14",
    formula: {
      x: "x = ∫(u² − v²), u = 7(t−1/6)(t−1/2)(t−5/6)",
      y: "y = ∫2uv, v = 7·U6(t)",
      box: "t ∈ [0,1]",
    },
    pieces: [{ name: "Fig. 14", ...speedCurve(stationCubic, times(U6, 7)), formula: "the mixed pair of Fig. 14" }],
    ref: "long",
  },
  {
    id: "fig14",
    title: "Fig. 14 — the station-based export, re-cut to the 15 spans of Fig. 4",
    formula: {
      x: "x = ∫(u² − v²), u = 7(t−1/6)(t−1/2)(t−5/6)",
      y: "y = ∫2uv, v = 7·U6(t)",
      box: "t ∈ [0,1]",
    },
    pieces: [{ name: "Fig. 14", ...speedCurve(stationCubic, times(U6, 7)), formula: "the station-based Fig. 14" }],
    ref: "long",
    maxSpans: 40,
  },
  {
    id: "14b",
    formula: {
      x: "x = ∫(u² − v²)dt, u = 5(t−1/8)(t−3/8)(t−5/8)(t−7/8)",
      y: "y = ∫2uv dt, v = 7·U6(t)",
      box: "t ∈ [−1,1]",
    },
    pieces: [
      {
        name: "Fig. 14b",
        ...speedCurve(
          stationSpeed([rat(1, 8), rat(3, 8), rat(5, 8), rat(7, 8)], q(5n)),
          times(U6, 7),
        ),
        formula: "the station quartic with 7·U6",
      },
    ],
    ref: "short",
  },
  {
    id: "14c",
    formula: {
      x: "x = ∫(u² − v²)dt, u = 7(t−1/8)(t−1/3)(t−3/4)",
      y: "y = ∫2uv dt, v = 7·U6(t)",
      box: "t ∈ [−1,1]",
    },
    pieces: [
      {
        name: "Fig. 14c",
        ...speedCurve(stationSpeed([rat(1, 8), rat(1, 3), rat(3, 4)], q(7n)), times(U6, 7)),
        formula: "the asymmetric station cubic with 7·U6",
      },
    ],
    ref: "short",
  },
  {
    id: "14d",
    formula: {
      x: "x = ∫(u² − v²)dt, u = 7(t−1/6)(t−1/2)(t−5/6)",
      y: "y = ∫2uv dt, v = 5·U4(t)",
      box: "t ∈ [−1,1]",
    },
    pieces: [
      {
        name: "Fig. 14d",
        ...speedCurve(stationCubic, times(U4, 5)),
        formula: "the station cubic with 5·U4",
      },
    ],
    ref: "short",
  },
  {
    id: "g3pair",
    formula: {
      x: "x = T4(t) and x = T6(t), each placed at its G3 station",
      y: "y = T7(t) and y = T7(t)",
      box: "t ∈ [−1,1] for each curve; the placement is a rotation and a translation",
    },
    pieces: g3.pieces,
    ref: "short",
    note: `the join is at t = ${g3.join!.t1.toFixed(4)} and t = ${g3.join!.t2.toFixed(4)}; Δκ ${g3.join!.dKappa.toExponential(1)}, Δ(dκ/ds) ${g3.join!.dRate.toExponential(1)}`,
  },
];

// ---------------------------------------------------------------- the operator's next set

/** scale every coefficient of a polynomial by a rational */
const polyScale = (a: Qa[], k: Qa): Qa[] => a.map((c) => qmul(c, k));

/** the exact rule maps of app/src/lib/chebyshev-joins.ts, as polynomial arithmetic */
const RULE_EXACT: Record<string, (u: Qa[], v: Qa[]) => { xp: Qa[]; yp: Qa[] }> = {
  square: (u, v) => ({ xp: polySub(polyMul(u, u), polyMul(v, v)), yp: polyScale(polyMul(u, v), q(2n)) }),
  conjugate: (u, v) => ({ xp: polySub(polyMul(u, u), polyMul(v, v)), yp: polyScale(polyMul(u, v), q(-2n)) }),
  cube: (u, v) => ({
    xp: polySub(polyMul(polyMul(u, u), u), polyScale(polyMul(u, polyMul(v, v)), q(3n))),
    yp: polySub(polyScale(polyMul(polyMul(u, u), v), q(3n)), polyMul(polyMul(v, v), v)),
  }),
  fourth: (u, v) => {
    const u2 = polyMul(u, u);
    const v2 = polyMul(v, v);
    return {
      xp: polyAdd(polySub(polyMul(u2, u2), polyScale(polyMul(u2, v2), q(6n))), polyMul(v2, v2)),
      yp: polySub(polyScale(polyMul(polyMul(u2, u), v), q(4n)), polyScale(polyMul(u, polyMul(v2, v)), q(4n))),
    };
  },
  // the y term the /chebyshev/ page uses: 4u³v − 4uv², which is not the fourth power
  fourthPage: (u, v) => {
    const u2 = polyMul(u, u);
    const v2 = polyMul(v, v);
    return {
      xp: polyAdd(polySub(polyMul(u2, u2), polyScale(polyMul(u2, v2), q(6n))), polyMul(v2, v2)),
      yp: polySub(polyScale(polyMul(polyMul(u2, u), v), q(4n)), polyScale(polyMul(u, v2), q(4n))),
    };
  },
  coordinate: (u, v) => ({ xp: polyMul(u, u), yp: polyMul(v, v) }),
  quarter: (u, v) => ({ xp: polyScale(polyMul(u, v), q(2n)), yp: polySub(polyMul(u, u), polyMul(v, v)) }),
  hyperbolic: (u, v) => ({ xp: polyAdd(polyMul(u, u), polyMul(v, v)), yp: polyScale(polyMul(u, v), q(2n)) }),
  linear: (u, v) => ({
    xp: polyAdd(polySub(polyMul(u, u), polyMul(v, v)), u),
    yp: polyScale(polyMul(u, v), q(2n)),
  }),
  difference: (u, v) => ({ xp: polySub(polyMul(u, u), polyMul(v, v)), yp: polyMul(u, v) }),
};

/** T4, T7's own speeds: u = 4·U3, v = 7·U6, exact */
/** g(t) = (t + t³)/2, the c = 1 bend of the exp notes */
const bendG = [ZERO, rat(1, 2), ZERO, rat(1, 2)];

/** T6(g(t)): the composed x row, degree 18 */
const t6gRows = (): Qa[] => {
  const g = bendG;
  const g2 = polyMul(g, g);
  const g4 = polyMul(g2, g2);
  const g6 = polyMul(g4, g2);
  return polyAdd(
    polyAdd(polyScale(g6, q(32n)), polyScale(g4, q(-48n))),
    polyAdd(polyScale(g2, q(18n)), [q(-1n)]),
  );
};

const speed47u = polyDeriv(chebQ(4));
const speed47v = polyDeriv(chebQ(7));

const ruleFigure = (id: string, ruleId: string, ruleText: string): FigureSpec => {
  const { xp, yp } = RULE_EXACT[ruleId](speed47u, speed47v);
  return {
    id,
    formula: {
      x: `x = ∫(${ruleText.split(";")[0]})dt`,
      y: `y = ∫(${ruleText.split(";")[1]})dt`,
      box: "u = 4·U3(t), v = 7·U6(t); t ∈ [−1,1]",
    },
    pieces: [
      {
        name: id,
        xRows: polyIntegral(xp),
        yRows: polyIntegral(yp),
        formula: ruleText,
      },
    ],
    ref: "short",
  };
};

const eye23 = (): PieceSpec[] => {
  // a = 2 is even: the chord is on the y-axis after a shift of (−1, 0); the second
  // copy is that curve reflected in x. Both maps are rigid, so the chains stay exact.
  const base = { xRows: chebQ(2), yRows: chebQ(3), formula: "x = T2(t), y = T3(t)" };
  return [
    { name: "legs up", ...base, placement: { matrix: [1, 0, 0, 1], shift: [-1, 0] } },
    { name: "legs down", ...base, placement: { matrix: [-1, 0, 0, 1], shift: [1, 0] } },
  ];
};

const EXTRA: FigureSpec[] = [
  {
    id: "fig4",
    formula: { x: "x = T2(t) = 2t² − 1", y: "y = T3(t) = 4t³ − 3t", box: "t ∈ [−1,1]" },
    pieces: [{ name: "T2, T3", xRows: chebQ(2), yRows: chebQ(3), formula: "x = T2(t), y = T3(t)" }],
    ref: "short",
  },
  {
    id: "fig6",
    formula: { x: "x = T3(t) = 4t³ − 3t", y: "y = T4(t) = 8t⁴ − 8t² + 1", box: "t ∈ [−1,1]" },
    pieces: [{ name: "T3, T4", xRows: chebQ(3), yRows: chebQ(4), formula: "x = T3(t), y = T4(t)" }],
    ref: "short",
  },
  {
    id: "fig8",
    formula: {
      x: "x = T4(t) = 8t⁴ − 8t² + 1",
      y: "y = T5(t) = 16t⁵ − 20t³ + 5t",
      box: "t ∈ [−1,1]",
    },
    pieces: [{ name: "T4, T5", xRows: chebQ(4), yRows: chebQ(5), formula: "x = T4(t), y = T5(t)" }],
    ref: "short",
  },
  {
    id: "fig9",
    formula: {
      x: "x = T2(t) = 2t² − 1",
      y: "y = T3(t) = 4t³ − 3t",
      box: "one copy shifted to put the chord on the y-axis, the second reflected in x; t ∈ [−1,1]",
    },
    pieces: eye23(),
    ref: "short",
  },
  {
    id: "fig21",
    formula: {
      x: "x = T2(t) and x = T4(t)",
      y: "y = T3(t) and y = T5(t)",
      box: "two curves sharing the corner (1, 1); t ∈ [−1,1] for each",
    },
    pieces: [
      { name: "T2, T3", xRows: chebQ(2), yRows: chebQ(3), formula: "x = T2(t), y = T3(t)" },
      { name: "T4, T5", xRows: chebQ(4), yRows: chebQ(5), formula: "x = T4(t), y = T5(t)" },
    ],
    ref: "short",
  },
  {
    id: "fig13",
    formula: {
      x: "x = ∫(u² − v²)dt, u = 4·U3(t) = 32t³ − 16t",
      y: "y = ∫2uv dt, v = 14/3·t + 7/3·t³",
      box: "t ∈ [−1,1]",
    },
    pieces: [
      {
        name: "Fig. 13",
        ...speedCurve(polyDeriv(chebQ(4)), [ZERO, rat(14, 3), ZERO, rat(7, 3)]),
        formula: "u = 4·U3, v = a bent station cubic (c = 1)",
      },
    ],
    ref: "short",
  },
  ruleFigure("fig47", "square", "x = u² − v²; y = 2uv"),
  ruleFigure("fig48", "conjugate", "x = u² − v²; y = −2uv"),
  ruleFigure("fig49", "cube", "x = u³ − 3uv²; y = 3u²v − v³"),
  {
    id: "t6g",
    formula: {
      x: "x = T6(g(t)), g = (t + t³)/2",
      y: "y = T7(t)",
      box: "t ∈ [−1,1]; the exp notes' seventeen-crossing curve, degree 18",
    },
    pieces: [
      {
        name: "x = T6(g), y = T7",
        xRows: t6gRows(),
        yRows: chebQ(7),
        formula: "x = T6((t + t³)/2), y = T7(t)",
      },
    ],
    ref: "short",
  },
  {
    ...ruleFigure("fig50b", "fourthPage", "x = u⁴ − 6u²v² + v⁴; y = 4u³v − 4uv²"),
    maxSpans: 48,
  },
  {
    ...ruleFigure("fig50d", "fourth", "x = u⁴ − 6u²v² + v⁴; y = 4u³v − 4uv³"),
    title: "Fig. 17b — the fourth power, zoomed in (page Fig. 50)",
    fixedTitle: true,
    copyOf: "fig50",
    zoom: true,
    maxSpans: 48,
    // the crossing weave near the middle of the fish: x −1460…1740, y −400…2800
    view: { x: 140, y: 1200, side: 3200 },
  },
  {
    ...ruleFigure("fig50c", "fourthPage", "x = u⁴ − 6u²v² + v⁴; y = 4u³v − 4uv²"),
    copyOf: "fig50b",
    zoom: true,
    maxSpans: 48,
    // the knot is the small loop at the bottom tip, crossing at (−438, −288)
    view: { x: -400, y: -700, side: 1600 },
  },
  {
    ...ruleFigure("fig50", "fourth", "x = u⁴ − 6u²v² + v⁴; y = 4u³v − 4uv³"),
    maxSpans: 48,
    // the whole curve is a fish 15,500 wide and 103,744 tall; the middle (t = 0) sits at
    // the top of that display, so the square is centred there at the curve's own width
    view: { x: 0, y: 0, side: 15500 },
  },
  ruleFigure("fig51", "coordinate", "x = u²; y = v²"),
  ruleFigure("fig52", "quarter", "x = 2uv; y = u² − v²"),
  ruleFigure("fig53", "hyperbolic", "x = u² + v²; y = 2uv"),
  ruleFigure("fig54", "linear", "x = u² − v² + u; y = 2uv"),
  ruleFigure("fig55", "difference", "x = u² − v²; y = uv"),
  {
    id: "fig57",
    formula: {
      x: "x = ∫(u² − v²)dt, u = 4·U3(t)",
      y: "y = ∫2uv dt, v = 7·U6(t)",
      box: "the PH curve of T4, T7's own speed pair; t ∈ [−1,1] (the same curve as Fig. 47)",
    },
    pieces: [
      {
        name: "Fig. 57",
        ...speedCurve(speed47u, speed47v),
        formula: "the square rule on T4, T7's own speeds",
      },
    ],
    ref: "short",
  },
];

FIGURES.push(...EXTRA);

// ---------------------------------------------------------------- the chosen figure on /zeta-spiral/

/** the clock's walk the page draws: 24 rational turns from t = 0 to the second zero */
const zetaWalk = rationalSpiral(0, ZERO_HEIGHTS[1], 24, 64).walk;

FIGURES.push({
  id: "zeta-spiral",
  formula: {
    x: "x = Σ vₖ, each vₖ the rational unit vector ((q² − p²), 2pq)/(q² + p²)",
    y: "y = the same walk, from t = 0 to 21.022040 in 24 steps",
    box: "24 rational turns nearest to the Riemann–Siegel theta's increments; every station an exact rational point",
  },
  pieces: [
    {
      name: "the clock's walk, 0 → 21.022040",
      xRows: [],
      yRows: [],
      polyline: zetaWalk,
      derivedFrom: "drawing",
      formulaKind: "drawing",
      formula: "centripetal Catmull-Rom through the 25 stations the page draws, one cubic per step",
      tier: "sampled",
    },
  ],
  ref: "short",
  maxSpans: 40,
  note: "each step's true turn is replaced by the closest rational turn p/q (worst 0.69°); the stations are exact rational points and the chain through them is the drawing /zeta-spiral/ shows",
});

// ---------------------------------------------------------------- the chain

interface Span {
  controls: Pt[]; // Bernstein controls of the exact span, degree n
  cubic: Pt[]; // the four-point cubic matching the ends and their tangents
  error: number; // sampled, as a share of the reference
  u0: number;
  u1: number;
  /** the span's parameter interval in t, for a catalogue piece (may be ±∞) */
  tStart?: number;
  tEnd?: number;
}

/** de Casteljau: the point at u, and the two exact halves */
function split(controls: Pt[], u: number): { point: Pt; left: Pt[]; right: Pt[] } {
  const n = controls.length - 1;
  const work = controls.map((p) => [...p] as Pt);
  const left: Pt[] = [[...work[0]] as Pt];
  const right: Pt[] = [[...work[n]] as Pt];
  for (let level = 1; level <= n; level++) {
    for (let i = 0; i < n - level + 1; i++) {
      work[i] = [
        (1 - u) * work[i][0] + u * work[i + 1][0],
        (1 - u) * work[i][1] + u * work[i + 1][1],
      ];
    }
    left.push([...work[0]] as Pt);
    right.unshift([...work[n - level]] as Pt);
  }
  return { point: work[0], left, right };
}

const evalBezier = (controls: Pt[], u: number): Pt => split(controls, u).point;

/** the cubic that matches the span's ends and its end tangents */
function cubicOf(controls: Pt[]): Pt[] {
  const n = controls.length - 1;
  const p0 = controls[0];
  const pn = controls[n];
  const d0: Pt = [controls[1][0] - p0[0], controls[1][1] - p0[1]];
  const dn: Pt = [pn[0] - controls[n - 1][0], pn[1] - controls[n - 1][1]];
  // a Bézier's end tangent is n·(P1−P0); the Hermite cubic takes a third of it
  const k = n / 3;
  return [
    [p0[0], p0[1]],
    [p0[0] + k * d0[0], p0[1] + k * d0[1]],
    [pn[0] - k * dn[0], pn[1] - k * dn[1]],
    [pn[0], pn[1]],
  ];
}

/** the measured error of the cubic against the exact span, as a share of the reference */
function cubicError(controls: Pt[], cubic: Pt[], reference: number, samples = 16): { error: number; at: number } {
  let worst = 0;
  let at = 0.5;
  for (let i = 1; i < samples; i++) {
    const u = i / samples;
    const a = evalBezier(controls, u);
    const b = evalBezier(cubic, u);
    const e = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (e > worst) {
      worst = e;
      at = u;
    }
  }
  return { error: worst / reference, at };
}

/**
 * The proven per-span bound: a Bézier lies inside the box of its control points, so
 * the distance between a span and its cubic is at most the largest distance between
 * their control points once both are the same degree (raise the cubic to the span's
 * degree — exact). That is algebra on the control net, not a sample of the curve.
 */
function controlBound(span: Pt[], cubic: Pt[], reference: number): number {
  const n = span.length - 1;
  const elev = (a: number[]): number[] => {
    // degree elevation in floats: exact arithmetic, no 1e-9 reconstruction floor
    let r = [...a];
    while (r.length < n + 1) {
      const m = r.length - 1;
      const out = [r[0]];
      for (let k = 1; k <= m; k++) out.push((k / (m + 1)) * r[k - 1] + (1 - k / (m + 1)) * r[k]);
      out.push(r[m]);
      r = out;
    }
    return r;
  };
  const ex = elev(cubic.map((p) => p[0]));
  const ey = elev(cubic.map((p) => p[1]));
  let worst = 0;
  for (let k = 0; k <= n; k++) worst = Math.max(worst, Math.hypot(ex[k] - span[k][0], ey[k] - span[k][1]));
  return worst / reference;
}

/** split the Bézier at the given increasing parameters, exactly (de Casteljau) */
function partition(controls: Pt[], us: number[]): Pt[][] {
  const pieces: Pt[][] = [];
  let rest = controls;
  let prev = 0;
  for (const u of us) {
    const local = (u - prev) / (1 - prev);
    const { left, right } = split(rest, local);
    pieces.push(left);
    rest = right;
    prev = u;
  }
  pieces.push(rest);
  return pieces;
}

function chain(controls: Pt[], tol: number, reference: number, u0 = 0, u1 = 1, depth = 0): Span[] {
  const cubic = cubicOf(controls);
  const bound = controlBound(controls, cubic, reference);
  if (bound <= tol || depth > 30) {
    const { error } = cubicError(controls, cubic, reference);
    return [{ controls, cubic, error, u0, u1 }];
  }
  const mid = (u0 + u1) / 2;
  const { left, right } = split(controls, 0.5);
  return [
    ...chain(left, tol, reference, u0, mid, depth + 1),
    ...chain(right, tol, reference, mid, u1, depth + 1),
  ];
}

// ---------------------------------------------------------------- one piece

interface PieceExport {
  name: string;
  box: { x0: number; y0: number; x1: number; y1: number; width: number; height: number };
  reference: number;
  referenceKind: "long side" | "short side";
  bezier: { x: Qa[]; y: Qa[] };
  /** the exact rational formula behind a catalogue piece: x = xh/w, y = yh/w */
  exact?: { xh: Qa[]; yh: Qa[]; w: Qa[] };
  tier: "exact" | "fitted" | "sampled";
  derivedFrom: "formula" | "control" | "rows" | "drawing";
  formulaKind: "polynomial" | "rational" | "fit" | "sampled" | "drawing";
  spans: Span[];
  worst: number;
  /** the operator's span rule, when it was applied: spans <= highest power + 1 */
  rule?: { degree: number; target: number; oldSpans: number; oldWorst: number; error: number };
  /** the previous 0.1% chain, drawn behind in 50% grey when the rule's error is big */
  underlay?: Pt[][];
  placement?: Placement;
}

const boxOf = (points: Pt[]) => {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const [x, y] of points) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const width = x1 - x0;
  const height = y1 - y0;
  if (!Number.isFinite(width) || !Number.isFinite(height) || !(width > 1e-9) || !(height > 1e-9)) {
    throw new Error("degenerate curve: the sampled box is not finite");
  }
  return { x0, y0, x1, y1, width, height };
};

/** a catalogue piece whose formula is a ratio of polynomials: fitted cubics, measured */
function prepareRational(spec: PieceSpec, ref: "long" | "short", tol: number): PieceExport {
  const curve = spec.rational as RationalCurve;
  const intervals = spec.intervals ?? [[-Infinity, Infinity]];
  const segs = intervals.flatMap(([a, b]) => rationalInterval(curve, a, b));
  const samples = segs.flatMap((s) => sampleSegment(s, 240));
  const box = boxOf(samples);
  const reference = (ref === "short" ? Math.min(box.width, box.height) : Math.max(box.width, box.height)) || 1;
  const spans: Span[] = segs.flatMap((s) => fitRational(s, tol, reference)).map((f) => ({
    controls: [] as Pt[],
    cubic: f.cubic,
    error: f.error,
    u0: f.u0,
    u1: f.u1,
    tStart: f.tStart,
    tEnd: f.tEnd,
  }));
  return {
    name: spec.name,
    box,
    reference,
    referenceKind: ref === "short" ? "short side" : "long side",
    bezier: { x: [], y: [] },
    exact: { xh: curve.xh, yh: curve.yh, w: curve.w },
    tier: spec.tier ?? "fitted",
    derivedFrom: spec.derivedFrom ?? "formula",
    formulaKind: spec.formulaKind ?? "rational",
    spans,
    worst: Math.max(...spans.map((s) => s.error)),
    placement: spec.placement,
  };
}

/** a piece whose formula contains cos or sin: sampled, and the file says so */
function prepareSampled(spec: PieceSpec, ref: "long" | "short", tol: number): PieceExport {
  const sampled = spec.sampled as { at: (t: number) => [number, number]; t0: number; t1: number };
  const at = sampled.at;
  const samples: Pt[] = [];
  for (let i = 0; i <= 2000; i++) samples.push(at(sampled.t0 + ((sampled.t1 - sampled.t0) * i) / 2000) as Pt);
  const box = boxOf(samples);
  const reference = (ref === "short" ? Math.min(box.width, box.height) : Math.max(box.width, box.height)) || 1;
  const spans: Span[] = fitSampled(at, sampled.t0, sampled.t1, tol, reference).map((f) => ({
    controls: [] as Pt[],
    cubic: f.cubic,
    error: f.error,
    u0: f.u0,
    u1: f.u1,
    tStart: f.tStart,
    tEnd: f.tEnd,
  }));
  return {
    name: spec.name,
    box,
    reference,
    referenceKind: ref === "short" ? "short side" : "long side",
    bezier: { x: [], y: [] },
    tier: "sampled",
    derivedFrom: spec.derivedFrom ?? "drawing",
    formulaKind: spec.formulaKind ?? "sampled",
    spans,
    worst: Math.max(...spans.map((s) => s.error)),
    placement: spec.placement,
  };
}

/** Hermite cubic through a sampled formula's ends and end tangents, splitting until the measured error passes */
function fitSampled(
  at: (t: number) => [number, number],
  t0: number,
  t1: number,
  tol: number,
  reference: number,
  depth = 0,
): FittedSpan[] {
  const h = Math.max((t1 - t0) / 500, 1e-9);
  const p0 = at(t0);
  const p1 = at(t1);
  const d0 = at(t0 + h);
  const d1 = at(t1 - h);
  const v0: Pt = [(d0[0] - p0[0]) / h, (d0[1] - p0[1]) / h];
  const v1: Pt = [(p1[0] - d1[0]) / h, (p1[1] - d1[1]) / h];
  const span = t1 - t0;
  const cubic: Pt[] = [
    [p0[0], p0[1]],
    [p0[0] + (v0[0] * span) / 3, p0[1] + (v0[1] * span) / 3],
    [p1[0] - (v1[0] * span) / 3, p1[1] - (v1[1] * span) / 3],
    [p1[0], p1[1]],
  ];
  let error = 0;
  for (let i = 1; i < 33; i++) {
    const u = i / 33;
    const a = at(t0 + span * u);
    const b = evalPoint(cubic, u);
    error = Math.max(error, Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  error /= reference;
  if (error <= tol / 2 || depth > 26) {
    return [{ controls: [], cubic, error, u0: t0, u1: t1, tStart: t0, tEnd: t1 }];
  }
  const mid = (t0 + t1) / 2;
  return [
    ...fitSampled(at, t0, mid, tol, reference, depth + 1),
    ...fitSampled(at, mid, t1, tol, reference, depth + 1),
  ];
}

/** a piece that is the record's own stored drawing: a Hermite chain fitted through its points */
function preparePolyline(spec: PieceSpec, ref: "long" | "short", tol: number): PieceExport {
  const raw = (spec.polyline as number[][]).map(([x, y]) => [x, y] as Pt);
  // a repeated station would give a zero-length step and a NaN tangent: keep one copy
  const all = raw.filter((p, i) => i === 0 || Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]) > 1e-9);
  const first = all[0];
  const last = all[all.length - 1];
  const closed = Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-6;
  const points = closed ? all.slice(0, -1) : all;
  const box = boxOf(all);
  const reference = (ref === "short" ? Math.min(box.width, box.height) : Math.max(box.width, box.height)) || 1;
  const spans: Span[] = catmullRomChain(points, closed).map((cubic, i) => ({
    controls: [] as Pt[],
    cubic,
    error: 0,
    u0: i / points.length,
    u1: (i + 1) / points.length,
    tStart: i / points.length,
    tEnd: (i + 1) / points.length,
  }));
  return {
    name: spec.name,
    box,
    reference,
    referenceKind: ref === "short" ? "short side" : "long side",
    bezier: { x: [], y: [] },
    tier: "sampled",
    derivedFrom: spec.derivedFrom ?? "drawing",
    formulaKind: spec.formulaKind ?? "sampled",
    spans,
    worst: Math.max(...spans.map((s) => s.error)),
    placement: spec.placement,
  };
}

/**
 * Centripetal Catmull-Rom through every stored station, as cubic Béziers: the curve passes
 * through each point exactly and is smooth between them. This is the repository's drawing
 * rule for a sequence of exact stations — "join the exact stations with a cubic Bézier chain,
 * never straight segments" — so the chain is the curve the page draws, not a fit to it.
 */
function catmullRomChain(points: Pt[], closed: boolean): Pt[][] {
  const n = points.length;
  const at = (i: number): Pt => {
    if (closed) return points[((i % n) + n) % n];
    return points[Math.max(0, Math.min(n - 1, i))];
  };
  const out: Pt[][] = [];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const step = (a: Pt, b: Pt) => Math.max(Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.5), 1e-6);
    const d01 = step(p0, p1);
    const d12 = step(p1, p2);
    const d23 = step(p2, p3);
    const t1 = d01;
    const t2 = t1 + d12;
    const t3 = t2 + d23;
    const tangent = (a: Pt, b: Pt, c: Pt, ta: number, tb: number, tc: number): Pt => [
      (b[0] - a[0]) / (tb - ta) - (c[0] - a[0]) / (tc - ta) + (c[0] - b[0]) / (tc - tb),
      (b[1] - a[1]) / (tb - ta) - (c[1] - a[1]) / (tc - ta) + (c[1] - b[1]) / (tc - tb),
    ];
    const m1 = tangent(p0, p1, p2, 0, t1, t2);
    const m2 = tangent(p1, p2, p3, t1, t2, t3);
    out.push([
      [p1[0], p1[1]],
      [p1[0] + ((t2 - t1) * m1[0]) / 3, p1[1] + ((t2 - t1) * m1[1]) / 3],
      [p2[0] - ((t2 - t1) * m2[0]) / 3, p2[1] - ((t2 - t1) * m2[1]) / 3],
      [p2[0], p2[1]],
    ]);
  }
  return out;
}

/** kept for the record: the point-by-point fit the Catmull-Rom chain replaced (2026-12-08) */
function fitPolyline(points: Pt[], tol: number, reference: number): FittedSpan[] {
  const cum = [0];
  for (let i = 1; i < points.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const total = cum[cum.length - 1] || 1;
  const s = cum.map((c) => c / total);
  const tangent = (i: number): Pt => {
    const a = Math.max(0, i - 1);
    const b = Math.min(points.length - 1, i + 1);
    const ds = s[b] - s[a] || 1;
    return [(points[b][0] - points[a][0]) / ds, (points[b][1] - points[a][1]) / ds];
  };
  const fit = (i0: number, i1: number) => {
    const h = s[i1] - s[i0];
    const v0 = tangent(i0);
    const v1 = tangent(i1);
    const cubic: Pt[] = [
      points[i0],
      [points[i0][0] + (v0[0] * h) / 3, points[i0][1] + (v0[1] * h) / 3],
      [points[i1][0] - (v1[0] * h) / 3, points[i1][1] - (v1[1] * h) / 3],
      points[i1],
    ];
    let worst = 0;
    let at = -1;
    for (let i = i0 + 1; i < i1; i++) {
      const u = (s[i] - s[i0]) / (h || 1);
      const p = evalPoint(cubic, u);
      const d = Math.hypot(p[0] - points[i][0], p[1] - points[i][1]);
      if (d > worst) {
        worst = d;
        at = i;
      }
    }
    return { cubic, worst: worst / reference, at };
  };
  const rec = (i0: number, i1: number, depth: number): FittedSpan[] => {
    const { cubic, worst, at } = fit(i0, i1);
    if (worst <= tol / 2 || at <= i0 || i1 - i0 < 3 || depth > 20) {
      return [{ controls: [], cubic, error: worst, u0: s[i0], u1: s[i1], tStart: s[i0], tEnd: s[i1] }];
    }
    return [...rec(i0, at, depth + 1), ...rec(at, i1, depth + 1)];
  };
  return rec(0, points.length - 1, 0);
}

/** the point of a cubic at u */
function evalPoint(cubic: Pt[], u: number): Pt {
  const s = 1 - u;
  const b = [s * s * s, 3 * s * s * u, 3 * s * u * u, u * u * u];
  return [
    b[0] * cubic[0][0] + b[1] * cubic[1][0] + b[2] * cubic[2][0] + b[3] * cubic[3][0],
    b[0] * cubic[0][1] + b[1] * cubic[1][1] + b[2] * cubic[2][1] + b[3] * cubic[3][1],
  ];
}

function prepare(spec: PieceSpec, ref: "long" | "short", tol: number, domain?: "unit" | [number, number]): PieceExport {
  if (spec.rational) return prepareRational(spec, ref, tol);
  if (spec.sampled) return prepareSampled(spec, ref, tol);
  if (spec.polyline) return preparePolyline(spec, ref, tol);
  const [lo, hi] = domain === undefined ? [-1, 1] : domain === "unit" ? [0, 1] : domain;
  if (!(hi > lo)) throw new Error(`degenerate parameter interval [${lo}, ${hi}]`);
  const xRows = domain === "unit" ? spec.xRows : substitute(spec.xRows, q(BigInt(hi - lo)), q(BigInt(lo)));
  const yRows = domain === "unit" ? spec.yRows : substitute(spec.yRows, q(BigInt(hi - lo)), q(BigInt(lo)));
  let bx = powerToBezier(xRows);
  let by = powerToBezier(yRows);
  while (by.length < bx.length) by = elevate(by);
  while (bx.length < by.length) bx = elevate(bx);
  // a line or a quadratic is a degenerate cubic; raise both together to at least four
  while (bx.length < 4) {
    bx = elevate(bx);
    by = elevate(by);
  }

  let controls: Pt[] = bx.map((c, i) => [num(c), num(by[i])]);
  // a trimmed variant is the parent's own curve on a shorter parameter interval: the split
  // is exact in Bernstein space, so the chain is the trimmed curve, not the whole parent
  if (spec.subRange) {
    const [u0, u1] = spec.subRange;
    if (u0 > 0) controls = split(controls, u0).right;
    const local = u1 >= 1 ? 1 : (u1 - u0) / (1 - u0);
    controls = split(controls, local).left;
  }

  // the drawn curve's own box, sampled evenly in u
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let i = 0; i <= 800; i++) {
    const p = evalBezier(controls, i / 800);
    x0 = Math.min(x0, p[0]);
    x1 = Math.max(x1, p[0]);
    y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1]);
  }
  const width = x1 - x0;
  const height = y1 - y0;
  if (!Number.isFinite(width) || !Number.isFinite(height) || !(width > 1e-9) || !(height > 1e-9)) {
    throw new Error("degenerate curve: the sampled box is not finite");
  }
  const reference = (ref === "short" ? Math.min(width, height) : Math.max(width, height)) || 1;

  // the exported chain: first cut evenly in the Chebyshev clock (u = (1 + cos θ)/2),
  // then halve on the control bound inside each piece, recording every span's start
  const N0 = 8;
  const us = Array.from({ length: N0 - 1 }, (_, i) => (1 + Math.cos((Math.PI * (N0 - 1 - i)) / N0)) / 2);
  // scale-invariant: divide by a power of two so no intermediate leaves the double range
  let scale = 1;
  const maxAbs = Math.max(...controls.flatMap((p) => [Math.abs(p[0]), Math.abs(p[1])]));
  if (Number.isFinite(maxAbs) && maxAbs > 0) scale = 2 ** Math.max(0, Math.ceil(Math.log2(maxAbs)));
  const scaled: Pt[] = controls.map(([x, y]) => [x / scale, y / scale]);
  const seeds = partition(scaled, us);
  const bounds = [...us, 1];
  const spans: Span[] = [];
  let prev = 0;
  for (let i = 0; i < seeds.length; i++) {
    const a = prev;
    const b = bounds[i];
    spans.push(...chain(seeds[i], tol, reference / scale, a, b));
    prev = b;
  }
  for (const span of spans) span.cubic = span.cubic.map(([x, y]) => [x * scale, y * scale] as Pt);

  // The operator's rule, 2026-12-09: "no more than the highest power+1 for the number of
  // beziers. if there are x^7, then 8 beziers." A chain longer than that is re-fit at
  // exactly degree+1 spans. When the rule's error breaks the old 0.1% promise, the 0.1%
  // chain is kept as a 50% grey underlay behind the new black one, so the choice is seen.
  const degree = Math.max(xRows.length, yRows.length) - 1;
  const ruleTarget = Math.max(1, degree + 1);
  let rule: PieceExport["rule"];
  let underlay: Pt[][] | undefined;
  if (spans.length > ruleTarget) {
    const oldSpans = spans.length;
    const oldWorst = Math.max(...spans.map((s) => s.error));
    const usRule = Array.from({ length: ruleTarget - 1 }, (_, k) => (1 - Math.cos((Math.PI * (k + 1)) / ruleTarget)) / 2);
    const seedsRule = partition(scaled, usRule);
    const boundsRule = [...usRule, 1];
    const fresh: Span[] = [];
    let prevRule = 0;
    for (let i = 0; i < seedsRule.length; i++) {
      const a = prevRule;
      const b = boundsRule[i];
      const cubic = cubicOf(seedsRule[i]);
      const error = cubicError(seedsRule[i], cubic, reference / scale, 64).error;
      fresh.push({ controls: seedsRule[i], cubic, error, u0: a, u1: b });
      prevRule = b;
    }
    for (const span of fresh) span.cubic = span.cubic.map(([x, y]) => [x * scale, y * scale] as Pt);
    const error = Math.max(...fresh.map((s) => s.error));
    rule = { degree, target: ruleTarget, oldSpans, oldWorst, error };
    if (error >= 0.001) underlay = spans.map((s) => s.cubic.map((p) => [...p] as Pt));
    spans.splice(0, spans.length, ...fresh);
  }

  return {
    name: spec.name,
    box: { x0, y0, x1, y1, width, height },
    reference,
    referenceKind: ref === "short" ? "short side" : "long side",
    bezier: { x: bx, y: by },
    tier: spec.tier ?? "exact",
    derivedFrom: spec.derivedFrom ?? "formula",
    formulaKind: spec.formulaKind ?? "polynomial",
    spans,
    worst: Math.max(...spans.map((s) => s.error)),
    ...(rule ? { rule } : {}),
    ...(underlay ? { underlay } : {}),
    placement: spec.placement,
  };
}

// ---------------------------------------------------------------- the /exp/ panels

/**
 * The 26 chosen `/exp/` panels, as chains of their own position formulae.
 *
 * Three sources, one rule: the card prints x(t), y(t) and never a speed pair.
 *
 *  - `exp/rows.json` and `CURVES` in `app/src/lib/exp-family.ts` hold position rows
 *    (x(t), y(t) coefficients) already; nothing is integrated.
 *  - `exp/driven.json` holds the desk's definition — the p row, the flat spots and the
 *    amplitude. There the position is the exact integral of `x′ = p² − q², y′ = 2pq`,
 *    computed once here in exact fractions, and the file's note says so. This is the
 *    one case the formula rule allows: the record stores nothing else.
 */
interface ExpRow {
  uid: string;
  name: string;
  domain?: [number, number];
  x: string[];
  y: string[];
}
interface ExpDriven {
  uid: string;
  name: string;
  roots: string;
  amp: number;
  p: string[];
}

const EXP_ROWS = (() => {
  try {
    return JSON.parse(readFileSync(path.join(root, "exp/rows.json"), "utf8")) as ExpRow[];
  } catch {
    return [] as ExpRow[];
  }
})();
const EXP_DRIVEN = (() => {
  try {
    return JSON.parse(readFileSync(path.join(root, "exp/driven.json"), "utf8")) as ExpDriven[];
  } catch {
    return [] as ExpDriven[];
  }
})();
/** the chosen ids on /exp/, from the mirror the page's rating row writes */
const EXP_CHOSEN = (() => {
  const notes = JSON.parse(readFileSync(path.join(root, "workbench/figure-notes.json"), "utf8")) as {
    figures?: Array<{ id: string; page?: string; chosen?: boolean }>;
  };
  return (notes.figures ?? []).filter((f) => f.page === "/exp/" && f.chosen).map((f) => f.id);
})();

/** the panel's position curve, from whichever of the three sources holds its formula */
function expCurve(uid: string): ExpCurve | null {
  const row = EXP_ROWS.find((r) => r.uid === uid);
  if (row) return { uid, name: row.name, domain: row.domain ?? [-1, 1], x: row.x, y: row.y };
  const driven = EXP_DRIVEN.find((d) => d.uid === uid);
  if (driven) {
    const q = qAxis(String(driven.roots).split(/[, ]+/).filter(Boolean), Number(driven.amp));
    const built = expSpeedCurve(driven.p, q);
    return { ...built, uid, name: driven.name };
  }
  const known = EXP_CURVES.find((c) => c.uid === uid);
  return known ? { ...known, domain: known.domain ?? [0, 1] } : null;
}

/** the exact position rows of a panel, as Qa polynomials on its own interval */
function expRows(uid: string): { x: Qa[]; y: Qa[]; domain: [number, number] } | null {
  const c = expCurve(uid);
  if (!c) return null;
  const domain = c.domain ?? [0, 1];
  if (c.x && c.y) return { x: c.x.map(parseQ), y: c.y.map(parseQ), domain };
  // the even-odd form: X = w·Σ Ox[k]u^k, Y = Σ Ey[k]u^k, with w = 2t − 1 and u = w².
  // Expanding it here gives the same position rows x(t) = c + X, y(t) = Y; nothing is sampled.
  if (c.Ox && c.Ey) {
    const w = [q(-1n), q(2n)];
    const maxDeg = Math.max((c.Ox.length - 1) * 2 + 1, (c.Ey.length - 1) * 2);
    const powers: Qa[][] = [[ONE]];
    for (let i = 1; i <= maxDeg; i++) powers.push(polyMul(powers[i - 1], w));
    const sum = (rows: string[], offset: number): Qa[] => {
      const out: Qa[] = [];
      rows.forEach((value, k) => {
        const coeff = parseQ(value);
        const power = powers[offset + 2 * k];
        const term = power.map((p) => qmul(p, coeff));
        for (let i = 0; i < term.length; i++) out[i] = qadd(out[i] ?? ZERO, term[i]);
      });
      return out;
    };
    const X = sum(c.Ox, 1);
    const Y = sum(c.Ey, 0);
    const cx = c.c ? parseQ(c.c) : ZERO;
    X[0] = qadd(X[0] ?? ZERO, cx);
    return { x: X, y: Y, domain };
  }
  return null;
}

function expSpec(uid: string): FigureSpec {
  const c = expCurve(uid);
  const rows = expRows(uid);
  if (!c || !rows) throw new Error(`/exp/ panel ${uid}: no position formula`);
  const form = formulaText(c);
  const driven = EXP_DRIVEN.find((d) => d.uid === uid);
  const note = driven
    ? `position integrated exactly from the desk's definition: p = [${driven.p.join(", ")}], flat spots ${driven.roots}, amplitude ${driven.amp}`
    : c.Ox && c.Ey
      ? "the panel's even-odd position form X = w·O(u), Y = E(u) with w = 2t − 1 and u = w²; expanded exactly to x(t), y(t), nothing integrated or sampled"
      : "the /exp/ panel's own position rows x(t), y(t); nothing is integrated";
  return {
    id: uid,
    title: `${c.name} (from /exp/)`,
    collection: "exp",
    formula: {
      x: `x = ${form.x}`,
      y: `y = ${form.y}`,
      box:
        form.note === "monomial in t"
          ? `t ∈ [${rows.domain[0]}, ${rows.domain[1]}]`
          : `t ∈ [${rows.domain[0]}, ${rows.domain[1]}]; ${form.note}`,
    },
    pieces: [{ name: c.name, xRows: rows.x, yRows: rows.y, formula: `${form.x}; ${form.y}` }],
    ref: "short",
    maxSpans: 200,
    domain: rows.domain,
    note,
  };
}

/** the two details the operator named: a centre window and a lower-crossing window */
function expDetails(): FigureSpec[] {
  const details: FigureSpec[] = [];

  // Fig. 5 centre — c-0057-thirteenth: the same 3-unit window the page draws at t = 1/2
  const thirteenth = expSpec("c-0057-thirteenth");
  {
    const rows = expRows("c-0057-thirteenth")!;
    const cx = num(evalExact(rows.x, rat(1, 2)));
    const cy = num(evalExact(rows.y, rat(1, 2)));
    details.push({
      ...thirteenth,
      id: "exp-detail-fig5-centre-c-0057-thirteenth",
      title: "Fig. 5 centre — c-0057-thirteenth (from /exp/)",
      copyOf: "c-0057-thirteenth",
      zoom: true,
      view: { x: cx, y: cy, side: 3 },
      note: "a square window 3 units across, centred on the curve at t = 1/2; the whole chain is in the file",
    });
  }

  // Fig. 36 detail — T4(t + t³), T7 rotated · lower crossing, zoomed out slightly.
  // The whole rotated panel is not a chosen figure, so this window has no parent card on the
  // page; it stands alone and says it is a window.
  const rot = expSpec("composed-t4-g-t7-rot");
  {
    const c = expCurve("composed-t4-g-t7-rot")!;
    const nc = numericCurve(c);
    const points = crossings(nc, c.domain ?? [-1, 1], 240).map(([a]) => [
      polyAtD(nc.x, a),
      polyAtD(nc.y, a),
    ]);
    const lower = points.filter((p) => p[1] < 2);
    if (!lower.length) throw new Error("composed-t4-g-t7-rot: no lower crossings to frame");
    const xs = lower.map((p) => p[0]);
    const ys = lower.map((p) => p[1]);
    // the page frames this cluster at ×1.7; "zoomed out slightly" is ×2.0
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 2;
    details.push({
      ...rot,
      id: "exp-detail-fig36-composed-t4-g-t7-rot",
      title: "Fig. 36 detail — T4(t + t³), T7 rotated · lower crossing (from /exp/)",
      zoom: true,
      view: {
        x: (Math.min(...xs) + Math.max(...xs)) / 2,
        y: (Math.min(...ys) + Math.max(...ys)) / 2,
        side: span,
      },
      note: "a square window on the lower crossing cluster, a little wider than the page's zoom; the whole chain is in the file",
    });
  }

  return details;
}

/** the page's own display order: its CURVES, then the desk's saves, then the literal rows */
const EXP_SPECS: FigureSpec[] = [
  ...EXP_CURVES.filter((c) => EXP_CHOSEN.includes(c.uid)).map((c) => expSpec(c.uid)),
  ...EXP_DRIVEN.filter((d) => EXP_CHOSEN.includes(d.uid)).map((d) => expSpec(d.uid)),
  ...EXP_ROWS.filter((r) => EXP_CHOSEN.includes(r.uid)).map((r) => expSpec(r.uid)),
  ...expDetails(),
];
{
  const missing = EXP_CHOSEN.filter((id) => !EXP_SPECS.some((s) => s.id === id));
  if (missing.length) throw new Error(`/exp/ panels with no formula: ${missing.join(", ")}`);
}
const expById = new Map(EXP_SPECS.map((s) => [s.id, s]));

// ---------------------------------------------------------------- the command line

const argv = process.argv.slice(2);
const ids: string[] = [];
const tols = new Map<string, number>();
let globalTol = 0.001;
let maxSpans = 40;
let all = false;
let exp = false;
let every = false;
let outDir = out;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--all") all = true;
  else if (a === "--exp") exp = true;
  else if (a === "--every") every = true;
  else if (a === "--out-dir") outDir = path.resolve(root, argv[++i]);
  else if (a === "--chosen") ids.push("--chosen");
  else if (a === "--tol") {
    const v = argv[++i];
    if (v.includes("=")) {
      const [id, value] = v.split("=");
      tols.set(id, Number(value));
    } else {
      globalTol = Number(v);
    }
  } else if (a === "--max-spans") {
    maxSpans = Number(argv[++i]);
  } else if (a.startsWith("--")) {
    throw new Error(`unknown option ${a}`);
  } else {
    ids.push(a);
  }
}
let wanted = all ? FIGURES.map((f) => f.id) : ids.length ? ids : CHOSEN;
if (exp) wanted = EXP_SPECS.map((s) => s.id);
if (every) {
  // every export already on disk, by its own id: the rule reaches the whole set
  const from = existsSync(outDir) ? outDir : out;
  wanted = readdirSync(from)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""));
}
if (wanted.includes("--chosen")) {
  // every curve marked ** on /plates/, in the mirror's order; rows records only for now
  const mirror = JSON.parse(readFileSync(path.join(root, "workbench/curve-notes.json"), "utf8")) as {
    curves: Array<{ uid: string; chosen?: boolean }>;
  };
  wanted = mirror.curves
    .filter((c) => c.chosen)
    .map((c) => c.uid)
    .filter((uid) => Boolean(registrySpec(uid) || catalogueSpec(uid)));
  console.log(`--chosen: ${wanted.length} records with a formula (rows, control points, or a catalogue family)`);
}
const resolveSpec = (id: string): FigureSpec | null => {
  // a gothic arch is cut and mirrored, so its own drawing is the curve, not the parent's rows
  const row = REGISTRY.find((r) => r.uid === id);
  const params = row && typeof row.params === "object" ? (row.params as Record<string, { mode?: string }>) : null;
  if (params?.cut?.mode === "gothic") {
    const arch = catalogueSpec(id);
    if (arch) return arch;
  }
  const known = FIGURES.find((f) => f.id === id) ?? expById.get(id) ?? registrySpec(id);
  if (known) return known;
  const catalogue = catalogueSpec(id);
  // a catalogue curve is a rational curve of its own degree, not one of the eight display
  // figures, so it declares its own span cap: 40 is the display figures' bound
  if (catalogue) catalogue.maxSpans = catalogue.maxSpans ?? 200;
  return catalogue;
};
for (const id of wanted) {
  if (!resolveSpec(id)) console.log(`skip ${id}: no exact rows`);
}
wanted = wanted.filter((id) => {
  const known = Boolean(resolveSpec(id));
  if (!known) console.log(`skip ${id}: no figure or exact rows`);
  return known;
});

// ---------------------------------------------------------------- build, check, write

interface FigureExport {
  spec: FigureSpec;
  tol: number;
  pieces: PieceExport[];
  spansTotal: number;
  worst: number;
  box: { x0: number; y0: number; x1: number; y1: number; width: number; height: number };
}

let built: FigureExport[] = wanted
  .map((id): FigureExport | null => {
  const spec = resolveSpec(id);
  if (!spec) throw new Error(`no figure or exact rows for ${id}`);
  const tol = tols.get(id) ?? globalTol;
  try {
  const pieces = spec.pieces.map((p) => prepare(p, spec.ref, tol, spec.domain));
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const piece of pieces) {
    for (const span of piece.spans) {
      for (const [x, y] of span.cubic) {
        const placed = placePoint([x, y], piece.placement);
        x0 = Math.min(x0, placed[0]);
        x1 = Math.max(x1, placed[0]);
        y0 = Math.min(y0, placed[1]);
        y1 = Math.max(y1, placed[1]);
      }
    }
  }
  return {
    spec,
    tol,
    pieces,
    spansTotal: pieces.reduce((s, p) => s + p.spans.length, 0),
    worst: Math.max(...pieces.map((p) => p.worst)),
    box: { x0, y0, x1, y1, width: x1 - x0, height: y1 - y0 },
  };
  } catch (error) {
    console.error(`skip ${id}: ${(error as Error).message}`);
    return null;
  }
  })
  .filter((f): f is FigureExport => {
    if (f) return true;
    return false;
  });

const bad = built.flatMap((f) => {
  const cap = f.spec.maxSpans ?? maxSpans;
  return f.pieces
    .filter((p) => p.spans.length > cap || (p.worst >= f.tol && !p.rule))
    .map(
      (p) =>
        `${f.spec.id} · ${p.name}: ${p.spans.length} spans (cap ${cap}), error ${(100 * p.worst).toFixed(4)}% of the ${p.referenceKind} (tolerance ${(100 * f.tol).toFixed(3)}%)`,
    );
});
if (bad.length) {
  if (built.length === 1) {
    console.error("refusing to write: a chain is over its cap or its tolerance\n  " + bad.join("\n  "));
    process.exit(1);
  }
  // a batch writes every figure that passes and names the ones that do not
  const failed = new Set(bad.map((line) => line.split(" · ")[0]));
  console.error(`${bad.length} figure(s) skipped:\n  ` + bad.join("\n  "));
  built = built.filter((f) => !failed.has(f.spec.id));
}

mkdirSync(outDir, { recursive: true });

function placePoint(p: Pt, placement?: Placement): Pt {
  if (!placement) return p;
  const [a, b, c, d] = placement.matrix;
  const [x, y] = placement.shift;
  return [a * p[0] + b * p[1] + x, c * p[0] + d * p[1] + y];
}

const f6 = (v: number): string => Number(v.toFixed(6)).toString();

/** the pipeline the file records, by how exact the formula is */
function pipelineFor(p: PieceExport): string[] {
  if (p.tier === "sampled") {
    return [
      "the formula is evaluated directly; the stored path is not used",
      "the formula contains cos and sin and the lap's endpoint is irrational, so the curve is sampled, never claimed exact",
      "each span is a Hermite cubic through the formula's ends and end tangents",
      "spans halved until the measured error at 33 points is under half the tolerance",
    ];
  }
  if (p.tier === "fitted") {
    return [
      "the formula is a ratio of polynomials in t, written exactly in app/src/lib/catalogue-family.ts",
      "each interval is an exact rational Bezier: the projective map u = t/(1+t) brings t = infinity to a control point",
      "split by de Casteljau in homogeneous coordinates; each span matched by the cubic through its ends and end tangents",
      "spans halved until the measured error at 65 points is under half the tolerance",
    ];
  }
  return [
    "the exact rows are the record",
    "converted to the Bernstein basis exactly (app/src/lib/bezier-form.ts)",
    "split by de Casteljau; each span matched by the cubic through its ends and end tangents",
    "spans halved until the proven control-net bound is at most the tolerance",
  ];
}

for (const f of built) {
  let vb = [f.box.x0, f.box.y0, f.box.width, f.box.height];
  if (f.spec.view) {
    const { x, y, side } = f.spec.view;
    vb = [x - side / 2, y - side / 2, side, side];
  }
  const pad = Math.max(vb[2], vb[3]) * 0.02;
  vb[0] -= pad;
  vb[1] -= pad;
  vb[2] += 2 * pad;
  vb[3] += 2 * pad;
  const MM = 100;
  const kMM = MM / Math.max(vb[2], vb[3]);

  // Every path in one group, written in millimetres on a 100 mm artboard: the record's own
  // coordinates are on the store grid (10^7 units), and a renderer drawing numbers that large
  // shifts the curve inside its own viewBox. The drawing is unchanged; only the frame is mm.
  const toMM = (p: Pt): Pt => [(p[0] - vb[0]) * kMM, (p[1] - vb[1]) * kMM];
  const wMM = vb[2] * kMM;
  const hMM = vb[3] * kMM;
  const pathFor = (cubics: Pt[][], placement?: Placement, cls?: string, stroke = "#000000", opacity?: string): string => {
    const placed = cubics.map((c) => c.map((p) => toMM(placePoint(p, placement))));
    let d = `M ${f6(placed[0][0][0])} ${f6(placed[0][0][1])}`;
    for (const c of placed) d += ` C ${f6(c[1][0])} ${f6(c[1][1])}, ${f6(c[2][0])} ${f6(c[2][1])}, ${f6(c[3][0])} ${f6(c[3][1])}`;
    return `    <path${cls ? ` class="${cls}"` : ""} vector-effect="non-scaling-stroke" d="${d}" fill="none" stroke="${stroke}"${opacity ? ` stroke-opacity="${opacity}"` : ""} stroke-width="0.705556"\n          stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  // the grey underlay is the previous 0.1% chain; the black path is the degree+1 rule
  const paths = f.pieces
    .map((piece) => {
      const under = piece.underlay ? pathFor(piece.underlay, piece.placement, "chain-underlay", "#0000ff", "0.5") : "";
      const main = pathFor(piece.spans.map((s) => s.cubic), piece.placement);
      return [under, main].filter(Boolean).join("\n");
    })
    .join("\n");

  // The operator, 2026-12-09: a card presents x(t), y(t), never a speed pair. The Chebyshev
  // figures are DEFINED as a pair (u, v); expanding their exact integral gives the position
  // polynomial, so the card prints that instead of the integral it came from.
  const shownFormula = (() => {
    const piece0 = f.spec.pieces[0];
    const single = f.pieces.length === 1;
    const expand = (text: string, rows: Qa[] | undefined, letter: "x" | "y"): string =>
      single && text.includes("∫") && Array.isArray(rows) && rows.length > 1 ? polynomialText(`${letter}(t)`, rows) : text;
    return {
      ...f.spec.formula,
      x: expand(f.spec.formula.x, piece0?.xRows, "x"),
      y: expand(f.spec.formula.y, piece0?.yRows, "y"),
    };
  })();
  const note = f.spec.note ? `\n     ${f.spec.note}.` : "";
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" version="1.1"
     width="${f6(wMM)}mm" height="${f6(hMM)}mm"
     viewBox="0 0 ${f6(wMM)} ${f6(hMM)}">
  <!-- ${f.spec.id}: ${shownFormula.x}; ${shownFormula.y} (${shownFormula.box}).${note}
       ${f.pieces.length === 1 ? `${f.pieces[0].spans.length} cubic spans` : `${f.pieces.map((p) => `${p.name}: ${p.spans.length} spans`).join("; ")}`},
       worst error ${(100 * f.worst).toFixed(4)}% of the ${f.pieces[0].referenceKind}; long side 100 mm.
       +y is up in the model; the flip happens once, in the group below. -->
  <g transform="translate(0 ${f6(hMM)}) scale(1 -1)">
${paths}
  </g>
</svg>
`;

  const tText = (v: number): string => (v === Infinity ? "∞" : v === -Infinity ? "−∞" : String(Number(v.toPrecision(8))));
  const pieceJson = f.pieces.map((p) => ({
    name: p.name,
    tier: p.tier,
    box: p.box,
    errorReference: p.referenceKind,
    referenceSize: Number(p.reference.toFixed(6)),
    ...(p.bezier.x.length ? { bezierControls: { x: p.bezier.x.map(qText), y: p.bezier.y.map(qText) } } : {}),
    ...(p.exact
      ? {
          exact: {
            layout: "x = xh(t)/w(t), y = yh(t)/w(t); ascending coefficients in exact fractions",
            xh: p.exact.xh.map(qText),
            yh: p.exact.yh.map(qText),
            w: p.exact.w.map(qText),
          },
        }
      : {}),
    ...(p.placement
      ? {
          placement: {
            matrix: p.placement.matrix.map((v) => Number(v.toFixed(10))),
            shift: [Number(p.placement.shift[0].toFixed(10)), Number(p.placement.shift[1].toFixed(10))],
            note: "a rigid placement: p′ = matrix·p + shift (rotation, or reflection, never a scale); the chain's error is unchanged by it",
          },
        }
      : {}),
    chain: {
      spans: p.spans.length,
      worstError: Number(p.worst.toFixed(8)),
      worstPercentOfReference: Number((100 * p.worst).toFixed(5)),
      controls: p.spans.map((s) => s.cubic.map((q) => [Number(q[0].toFixed(6)), Number(q[1].toFixed(6))])),
      splits: p.spans.map((s) => Number(s.u0.toFixed(6))),
      ...(p.spans[0]?.tStart !== undefined
        ? { parameters: p.spans.map((s) => [tText(s.tStart as number), tText(s.tEnd as number)]) }
        : {}),
    },
    ...(p.rule
      ? {
          spanRule: {
            rule: "spans <= highest position power + 1",
            degree: p.rule.degree,
            target: p.rule.target,
            previousSpans: p.rule.oldSpans,
            previousWorstPercent: Number((100 * p.rule.oldWorst).toFixed(5)),
            errorPercent: Number((100 * p.rule.error).toFixed(5)),
          },
        }
      : {}),
    ...(p.underlay
      ? {
          underlay: {
            shown: true,
            spans: p.rule?.oldSpans ?? 0,
            worstPercent: Number((100 * (p.rule?.oldWorst ?? 0)).toFixed(5)),
            colour: "#0000ff",
            opacity: 0.5,
            note: "the previous 0.1% chain, drawn behind in 50% blue",
          },
        }
      : {}),
  }));

  const json =
    f.pieces.length === 1
      ? {
          format: "curve-lab.cubic-chain/1",
          name: f.spec.id,
          ...(f.spec.title ? { title: f.spec.title } : {}),
          ...(f.spec.fixedTitle ? { fixedTitle: true } : {}),
          ...(f.spec.collection ? { collection: f.spec.collection } : {}),
          formula: shownFormula,
          tier: f.pieces[0].tier,
          derivedFrom: f.pieces[0].derivedFrom,
          formulaKind: f.pieces[0].formulaKind,
          ...(f.spec.copyOf ? { copyOf: f.spec.copyOf } : {}),
          ...(f.spec.note ? { note: f.spec.note } : {}),
          ...(f.spec.zoom ? { zoom: true } : {}),
          pipeline: f.spec.pipeline ?? pipelineFor(f.pieces[0]),
          tolerance: f.tol,
          maxSpans: f.spec.maxSpans ?? maxSpans,
          errorReference: f.pieces[0].referenceKind,
          referenceSize: Number(f.pieces[0].reference.toFixed(6)),
          box: f.pieces[0].box,
          ...(pieceJson[0].bezierControls ? { bezierControls: pieceJson[0].bezierControls } : {}),
          ...(pieceJson[0].exact ? { exact: pieceJson[0].exact } : {}),
          chain: pieceJson[0].chain,
          ...(pieceJson[0].spanRule ? { spanRule: pieceJson[0].spanRule } : {}),
          ...(pieceJson[0].underlay ? { underlay: pieceJson[0].underlay } : {}),
          svg: {
            longSideMm: 100,
            widthMm: Number((vb[2] * kMM).toFixed(3)),
            heightMm: Number((vb[3] * kMM).toFixed(3)),
            ...(f.spec.view ? { view: f.spec.view, note: "a square window on the model; the whole chain is in this file" } : {}),
          },
        }
      : {
          format: "curve-lab.cubic-chain/1",
          name: f.spec.id,
          ...(f.spec.title ? { title: f.spec.title } : {}),
          ...(f.spec.fixedTitle ? { fixedTitle: true } : {}),
          ...(f.spec.collection ? { collection: f.spec.collection } : {}),
          formula: shownFormula,
          tier: f.pieces[0].tier,
          derivedFrom: f.pieces[0].derivedFrom,
          formulaKind: f.pieces[0].formulaKind,
          ...(f.spec.copyOf ? { copyOf: f.spec.copyOf } : {}),
          ...(f.spec.note ? { note: f.spec.note } : {}),
          ...(f.spec.zoom ? { zoom: true } : {}),
          pipeline: f.spec.pipeline ?? [
            "each piece's own formula is the record",
            ...pipelineFor(f.pieces[0]).slice(1),
            "each piece placed by a rigid map (rotation or reflection), never a scale",
          ],
          tolerance: f.tol,
          maxSpans: f.spec.maxSpans ?? maxSpans,
          errorReference: "short side of each piece's own box",
          spansTotal: f.spansTotal,
          underlayShown: f.pieces.some((p) => p.underlay),
          chains: pieceJson,
          svg: {
            longSideMm: 100,
            widthMm: Number((vb[2] * kMM).toFixed(3)),
            heightMm: Number((vb[3] * kMM).toFixed(3)),
            ...(f.spec.view ? { view: f.spec.view, note: "a square window on the model; the whole chain is in this file" } : {}),
          },
        };

  writeFileSync(path.join(outDir, `${f.spec.id}.svg`), svg);
  writeFileSync(path.join(outDir, `${f.spec.id}.json`), `${JSON.stringify(json, null, 2)}\n`);
  console.log(
    `${f.spec.id}: ${f.pieces.map((p) => `${p.spans.length} spans`).join(" + ")}, ` +
      `worst ${(100 * f.worst).toFixed(4)}% of the ${f.pieces[0].referenceKind}` +
      (f.pieces.length > 1 ? ` (${f.spansTotal} spans in the figure)` : ""),
  );
}
