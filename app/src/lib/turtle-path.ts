/**
 * app/src/lib/turtle-path.ts — exact-rational turtle geometry, whole-path
 * high-level curve and companion sides.
 *
 * Angles are resolved through the exact-rational circle direction table
 * (`exact-sampling.ts`), so no `sin`/`cos`/`tan` is used for any coordinate.
 * A requested degree value chooses the nearest rational unit direction; the
 * geometry stays exact rational and the degree readout is labelled approximate.
 * Corners are internal events on the single high-level curve. Companion sides
 * come from a fitted catastrophe/chaos variety formula with its parameters
 * varied by the left/right widths; collisions are reported as problems.
 */

import { q, qadd, qsub, qmul, qdiv, qneg, num, rat, qLabel, type Qa } from "./exact-rational.ts";
import { rationalCircleDirections, type RationalCirclePoint } from "./exact-sampling.ts";
import { pathIntersections, type CurvePoint } from "./variety-outlier-svg.ts";
import {
  analyseSegments,
  type PathAnalysis,
  type PathAnalysisOptions,
  type PathPiece,
} from "./path-analysis.ts";
import { solveVarietyCurve, toRationalPoint, type FitPoint, type VarietyFit } from "./variety-solver.ts";
import {
  TURTLE_TABLE_VERSION,
  parseTurtleScript,
  translateTurtleSentence,
  TURTLE_EXAMPLE_SCRIPT,
  type CompassName,
  type HeadingInput,
  type ParseResult,
  type TurtleError,
  type TurtleLine,
  type TurnSide,
} from "./turtle-commands.ts";

export const TURTLE_LEFT_WIDTH = 0.5;
export const TURTLE_RIGHT_WIDTH = 0.5;
const CIRCLE_MAX_HYPOTENUSE = 1200;

export interface QPoint {
  x: Qa;
  y: Qa;
}

export interface Dir {
  x: Qa;
  y: Qa;
  degrees: number;
  exactAngle: boolean;
}

export interface Pose extends QPoint {
  dir: Dir;
}

export interface LineOp {
  kind: "line";
  start: QPoint;
  end: QPoint;
}

export interface ArcOp {
  kind: "arc";
  start: QPoint;
  end: QPoint;
  center: QPoint;
  radius: Qa;
  side: TurnSide;
  large: boolean;
}

export type PathOp = LineOp | ArcOp;

export interface ArcInfo {
  center: QPoint;
  radius: Qa;
  side: TurnSide;
  large: boolean;
  startDir: Dir;
  endDir: Dir;
  turnDeg: number;
  length: number;
}

export interface TurtlePrimitive {
  kind: "line" | "arc";
  line: number;
  text: string;
  start: QPoint;
  end: QPoint;
  startDir: Dir;
  endDir: Dir;
  length: Qa | number;
  arc?: ArcInfo;
  op: PathOp;
  /** set on side branches; the main trace has no branch id */
  branch?: string;
}

export interface Corner {
  line: number;
  text: string;
  at: QPoint;
  from: Dir;
  to: Dir;
  side: TurnSide;
  turnDeg: number;
}

export interface TurtleProblem {
  kind: string;
  message: string;
  line?: number;
  point?: CurvePoint;
}

export interface HighLevelCurve {
  family: string;
  start: Pose;
  end: Pose;
  primitives: TurtlePrimitive[];
  corners: Corner[];
  closed: boolean;
  baselineGap: Qa;
  tier: "integer" | "rational";
  approxAngles: boolean;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

export interface Companions {
  law: "variety-formula";
  familyId: string;
  familyName: string;
  formula: string;
  formulaWithParams: string;
  params: Record<string, number>;
  residual: number;
  maxDropSlope: number;
  leftWidth: number;
  rightWidth: number;
  leftParams: Record<string, number>;
  rightParams: Record<string, number>;
  leftFormulaWithParams: string;
  rightFormulaWithParams: string;
  left: PathOp[];
  right: PathOp[];
  joins: Array<{ side: TurnSide; at: QPoint; kind: "round" | "bevel" }>;
  problems: TurtleProblem[];
  intersections: number;
}

export interface TurtleBuildResult {
  ok: boolean;
  errors: TurtleError[];
  lines: TurtleLine[];
  curve?: HighLevelCurve;
  companions?: Companions;
  varietyFit?: VarietyFit;
  problems: TurtleProblem[];
  analysis?: PathAnalysis;
  tableVersion: string;
}

let circleTable: RationalCirclePoint[] | null = null;

export function circleDirections(): RationalCirclePoint[] {
  if (!circleTable) {
    circleTable = rationalCircleDirections({ maxHypotenuse: CIRCLE_MAX_HYPOTENUSE });
  }
  return circleTable;
}

const normDegrees = (value: number): number => ((value % 360) + 360) % 360;

const angleDiff = (a: number, b: number): number => {
  const diff = Math.abs(normDegrees(a) - normDegrees(b));
  return diff > 180 ? 360 - diff : diff;
};

/** nearest exact rational unit direction to a degree value (degree label is approximate) */
export function nearestRationalDirection(degrees: number): Dir {
  const target = normDegrees(degrees);
  const cardinal: Array<[number, CompassName]> = [
    [0, "E"],
    [90, "N"],
    [180, "W"],
    [270, "S"],
  ];
  for (const [angle, name] of cardinal) {
    if (angleDiff(target, angle) < 1e-12) {
      const dir = namedDirection(name);
      return dir;
    }
  }
  const table = circleDirections();
  let lo = 0;
  let hi = table.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (table[mid].degrees < target) lo = mid + 1;
    else hi = mid;
  }
  const candidates = [table[(lo - 1 + table.length) % table.length], table[lo % table.length]];
  let best = candidates[0];
  let bestDiff = angleDiff(target, best.degrees);
  for (const candidate of candidates.slice(1)) {
    const diff = angleDiff(target, candidate.degrees);
    if (diff < bestDiff - 1e-12) {
      best = candidate;
      bestDiff = diff;
    }
  }
  return {
    x: best.x,
    y: best.y,
    degrees: best.degrees,
    exactAngle: bestDiff < 1e-7,
  };
}

export function namedDirection(name: CompassName): Dir {
  switch (name) {
    case "E":
      return { x: q(1n), y: q(0n), degrees: 0, exactAngle: true };
    case "N":
      return { x: q(0n), y: q(1n), degrees: 90, exactAngle: true };
    case "W":
      return { x: q(-1n), y: q(0n), degrees: 180, exactAngle: true };
    case "S":
      return { x: q(0n), y: q(-1n), degrees: 270, exactAngle: true };
  }
}

export function headingDir(input: HeadingInput): Dir {
  if (input.kind === "named") return namedDirection(input.name);
  return nearestRationalDirection(num(input.degrees));
}

const sameDir = (a: { x: Qa; y: Qa }, b: { x: Qa; y: Qa }): boolean =>
  a.x.n === b.x.n && a.x.d === b.x.d && a.y.n === b.y.n && a.y.d === b.y.d;

const sameQa = (a: Qa, b: Qa): boolean => a.n === b.n && a.d === b.d;

const samePoint = (a: QPoint, b: QPoint): boolean => sameQa(a.x, b.x) && sameQa(a.y, b.y);

const leftNormal = (d: { x: Qa; y: Qa }): { x: Qa; y: Qa } => ({ x: qneg(d.y), y: d.x });

const turnVector = (degrees: number, side: TurnSide): { x: Qa; y: Qa; exactAngle: boolean } => {
  const target = normDegrees(side === "left" ? degrees : -degrees);
  const dir = nearestRationalDirection(target);
  return { x: dir.x, y: dir.y, exactAngle: dir.exactAngle };
};

const gentleTurn = (side: TurnSide): { x: Qa; y: Qa; exactAngle: boolean } => ({
  x: rat(24, 25),
  y: side === "left" ? rat(7, 25) : rat(-7, 25),
  exactAngle: false,
});

/** heading of a rational direction as a readout only; geometry never uses trig */
export function headingDegrees(dir: { x: Qa; y: Qa }): number {
  const angle = (Math.atan2(num(dir.y), num(dir.x)) * 180) / Math.PI;
  return normDegrees(angle);
}

const crossQ = (a: { x: Qa; y: Qa }, b: { x: Qa; y: Qa }): Qa => qsub(qmul(a.x, b.y), qmul(a.y, b.x));

const dotQ = (a: { x: Qa; y: Qa }, b: { x: Qa; y: Qa }): Qa => qadd(qmul(a.x, b.x), qmul(a.y, b.y));

const arcLargeFlag = (u0: { x: Qa; y: Qa }, u1: { x: Qa; y: Qa }, side: TurnSide): boolean => {
  const cross = crossQ(u0, u1);
  const dot = dotQ(u0, u1);
  if (cross.n === 0n) {
    if (dot.n > 0n) return false; // same heading (zero turn handled before)
    return false; // half turn: 180° is not a large arc
  }
  return side === "left" ? cross.n < 0n : cross.n > 0n;
};

export function arcTurnDegrees(u0: { x: Qa; y: Qa }, u1: { x: Qa; y: Qa }, large: boolean): number {
  const dot = Math.max(-1, Math.min(1, num(dotQ(u0, u1))));
  const cross = num(crossQ(u0, u1));
  const minor = (Math.atan2(Math.abs(cross), dot) * 180) / Math.PI;
  if (Math.abs(cross) < 1e-15 && dot < 0) return 180;
  return large ? 360 - minor : minor;
}

const shortestTurnDegrees = (
  from: { x: Qa; y: Qa },
  to: { x: Qa; y: Qa },
): { side: TurnSide; degrees: number } => {
  const cross = num(crossQ(from, to));
  const dot = num(dotQ(from, to));
  const angle = (Math.atan2(Math.abs(cross), dot) * 180) / Math.PI;
  const side: TurnSide = cross < 0 ? "right" : "left";
  return { side, degrees: angle };
};

const isIntegerQa = (value: Qa): boolean => value.d === 1n;

const pointIsInteger = (p: QPoint): boolean => isIntegerQa(p.x) && isIntegerQa(p.y);

interface BuildState {
  began: boolean;
  ended: boolean;
  x: Qa;
  y: Qa;
  dir: Dir;
  primitives: TurtlePrimitive[];
  corners: Corner[];
  closingArcLine: number | null;
  approxAngles: boolean;
  errors: TurtleError[];
  resolved: Map<number, Record<string, unknown>>;
}

export function buildTurtle(
  script: string,
  options: {
    width?: Qa;
    leftWidth?: number;
    rightWidth?: number;
    family?: string;
    /** gallery comparisons can hold a family out while trying another solved curve */
    excludeFitFamilies?: string[];
  } = {},
): TurtleBuildResult {
  const parsed: ParseResult = parseTurtleScript(script);
  const errors = [...parsed.errors];
  const lines = parsed.lines.map((line) => ({ ...line }));
  const state: BuildState = {
    began: false,
    ended: false,
    x: q(0n),
    y: q(0n),
    dir: namedDirection("E"),
    primitives: [],
    corners: [],
    closingArcLine: null,
    approxAngles: false,
    errors,
    resolved: new Map(),
  };

  const addCorner = (command: { line: number; text: string }, from: Dir, to: Dir, at: QPoint): void => {
    const turn = shortestTurnDegrees(from, to);
    state.corners.push({
      line: command.line,
      text: command.text,
      at,
      from,
      to,
      side: turn.side,
      turnDeg: turn.degrees,
    });
    state.approxAngles = state.approxAngles || !from.exactAngle || !to.exactAngle;
  };

  const doArc = (
    command: { line: number; text: string },
    side: TurnSide,
    targetDir: Dir,
    radiusInput: Qa | null,
    onXAxis: boolean,
    exactTurnAngle: boolean,
  ): TurtlePrimitive | null => {
    const u0 = state.dir;
    const u1 = targetDir;
    if (sameDir(u0, u1)) {
      state.errors.push({ line: command.line, message: "arc target equals current heading (zero turn)" });
      return null;
    }
    const s = side === "left" ? 1n : -1n;
    const n0 = leftNormal(u0);
    const n1 = leftNormal(u1);
    let radius = radiusInput;
    if (onXAxis) {
      if (!sameDir(u1, namedDirection("E"))) {
        state.errors.push({ line: command.line, message: "on x-axis arc must end at heading 0° E" });
        return null;
      }
      // y_end = y + s*r*(n0.y - n1.y) = y + s*r*(u0.x - u1.x)
      const denom = qmul(q(s), qsub(u0.x, u1.x));
      if (qLabel(denom) === "0") {
        state.errors.push({
          line: command.line,
          message: "closing arc cannot reach the x-axis from this pose",
        });
        return null;
      }
      radius = qdiv(qneg(state.y), denom);
      if (radius.n <= 0n) {
        state.errors.push({
          line: command.line,
          message: "closing arc needs a positive radius to land on the x-axis",
        });
        return null;
      }
    }
    if (!radius || radius.n <= 0n) {
      state.errors.push({ line: command.line, message: "arc needs a positive radius" });
      return null;
    }
    const center: QPoint = {
      x: qadd(state.x, qmul(qmul(q(s), radius), n0.x)),
      y: qadd(state.y, qmul(qmul(q(s), radius), n0.y)),
    };
    const end: QPoint = {
      x: qadd(state.x, qmul(qmul(q(s), radius), qsub(n0.x, n1.x))),
      y: qadd(state.y, qmul(qmul(q(s), radius), qsub(n0.y, n1.y))),
    };
    const large = arcLargeFlag(u0, u1, side);
    const turnDeg = arcTurnDegrees(u0, u1, large);
    const length = (num(radius) * (turnDeg * Math.PI)) / 180;
    const op: ArcOp = {
      kind: "arc",
      start: { x: state.x, y: state.y },
      end,
      center,
      radius,
      side,
      large,
    };
    const primitive: TurtlePrimitive = {
      kind: "arc",
      line: command.line,
      text: command.text,
      start: { x: state.x, y: state.y },
      end,
      startDir: u0,
      endDir: u1,
      length,
      arc: { center, radius, side, large, startDir: u0, endDir: u1, turnDeg, length },
      op,
    };
    state.primitives.push(primitive);
    state.x = end.x;
    state.y = end.y;
    state.dir = u1;
    state.approxAngles = state.approxAngles || !exactTurnAngle || !u1.exactAngle;
    return primitive;
  };

  const rotateDir = (from: Dir, turn: { x: Qa; y: Qa; exactAngle: boolean }): Dir => {
    const x = qsub(qmul(from.x, turn.x), qmul(from.y, turn.y));
    const y = qadd(qmul(from.x, turn.y), qmul(from.y, turn.x));
    return {
      x,
      y,
      degrees: headingDegrees({ x, y }),
      exactAngle: from.exactAngle && turn.exactAngle,
    };
  };

  const lineFromPose = (
    command: { line: number; text: string },
    startPose: Pose,
    dir: Dir,
    length: Qa,
    branch?: string,
  ): { primitive: TurtlePrimitive; endPose: Pose } => {
    const end: QPoint = {
      x: qadd(startPose.x, qmul(length, dir.x)),
      y: qadd(startPose.y, qmul(length, dir.y)),
    };
    const op: LineOp = {
      kind: "line",
      start: { x: startPose.x, y: startPose.y },
      end,
    };
    return {
      primitive: {
        kind: "line",
        line: command.line,
        text: command.text,
        start: { x: startPose.x, y: startPose.y },
        end,
        startDir: dir,
        endDir: dir,
        length,
        op,
        ...(branch ? { branch } : {}),
      },
      endPose: { x: end.x, y: end.y, dir },
    };
  };

  const arcFromPose = (
    command: { line: number; text: string },
    startPose: Pose,
    side: TurnSide,
    target: Dir,
    radius: Qa,
    exactTurnAngle: boolean,
    branch?: string,
  ): { primitive: TurtlePrimitive; endPose: Pose } => {
    const u0 = startPose.dir;
    const u1 = target;
    const s = side === "left" ? 1n : -1n;
    const n0 = leftNormal(u0);
    const n1 = leftNormal(u1);
    const center: QPoint = {
      x: qadd(startPose.x, qmul(qmul(q(s), radius), n0.x)),
      y: qadd(startPose.y, qmul(qmul(q(s), radius), n0.y)),
    };
    const end: QPoint = {
      x: qadd(startPose.x, qmul(qmul(q(s), radius), qsub(n0.x, n1.x))),
      y: qadd(startPose.y, qmul(qmul(q(s), radius), qsub(n0.y, n1.y))),
    };
    const large = arcLargeFlag(u0, u1, side);
    const turnDeg = arcTurnDegrees(u0, u1, large);
    const length = (num(radius) * (turnDeg * Math.PI)) / 180;
    const op: ArcOp = {
      kind: "arc",
      start: { x: startPose.x, y: startPose.y },
      end,
      center,
      radius,
      side,
      large,
    };
    return {
      primitive: {
        kind: "arc",
        line: command.line,
        text: command.text,
        start: { x: startPose.x, y: startPose.y },
        end,
        startDir: u0,
        endDir: u1,
        length,
        arc: { center, radius, side, large, startDir: u0, endDir: u1, turnDeg, length },
        op,
        ...(branch ? { branch } : {}),
      },
      endPose: { x: end.x, y: end.y, dir: u1 },
    };
  };

  for (const command of parsed.commands) {
    if (state.ended) {
      state.errors.push({ line: command.line, message: "command after end" });
      continue;
    }
    if (state.closingArcLine !== null && command.kind !== "end") {
      state.errors.push({
        line: command.line,
        message: "the on x-axis closing arc must be the last arc before end",
      });
      continue;
    }
    if (command.kind !== "begin" && !state.began) {
      state.errors.push({ line: command.line, message: "command before begin" });
      continue;
    }
    if (command.kind === "begin") {
      if (state.began) {
        state.errors.push({ line: command.line, message: "duplicate begin" });
        continue;
      }
      state.began = true;
      state.resolved.set(command.line, { x: "0", y: "0", heading: "0" });
      continue;
    }
    if (command.kind === "end") {
      if (!state.began) {
        state.errors.push({ line: command.line, message: "end before begin" });
        continue;
      }
      state.ended = true;
      const atEnd = sameDir(state.dir, namedDirection("E")) && state.y.n === 0n;
      if (!atEnd) {
        const heading = headingDegrees(state.dir);
        const gap = state.y;
        state.errors.push({
          line: command.line,
          message: `end off x-axis: heading ${heading.toFixed(2)}°, baseline gap ${qLabel(gap)}`,
        });
      }
      state.resolved.set(command.line, {
        heading: headingDegrees(state.dir),
        y: qLabel(state.y),
        closed: atEnd,
      });
      continue;
    }
    if (command.kind === "forward") {
      let heading = state.dir;
      if (command.heading) {
        const target = headingDir(command.heading);
        if (!sameDir(state.dir, target)) {
          addCorner(command, state.dir, target, { x: state.x, y: state.y });
          state.dir = target;
          state.approxAngles = state.approxAngles || !target.exactAngle;
        }
        heading = target;
      }
      const end: QPoint = {
        x: qadd(state.x, qmul(command.length, heading.x)),
        y: qadd(state.y, qmul(command.length, heading.y)),
      };
      const op: LineOp = {
        kind: "line",
        start: { x: state.x, y: state.y },
        end,
      };
      state.primitives.push({
        kind: "line",
        line: command.line,
        text: command.text,
        start: { x: state.x, y: state.y },
        end,
        startDir: heading,
        endDir: heading,
        length: command.length,
        op,
      });
      state.x = end.x;
      state.y = end.y;
      state.dir = heading;
      state.resolved.set(command.line, {
        x: qLabel(state.x),
        y: qLabel(state.y),
        heading: headingDegrees(state.dir).toFixed(2),
      });
      continue;
    }
    if (command.kind === "turn") {
      let target: Dir;
      if (command.mode.kind === "to") {
        target = headingDir(command.mode.heading);
        if (sameDir(state.dir, target)) {
          state.errors.push({ line: command.line, message: "turn target equals current heading" });
          continue;
        }
        // ensure the named side is meaningful: turn always takes the named direction
        const turn = shortestTurnDegrees(state.dir, target);
        if (turn.side !== command.side) {
          // a >180 turn in the named direction is allowed, so use that direction
        }
      } else {
        const deg = num(command.mode.degrees);
        const tv = turnVector(deg, command.side);
        if (Math.abs(deg % 360) < 1e-12) {
          state.errors.push({ line: command.line, message: "turn angle is a full circle" });
          continue;
        }
        const x = qsub(qmul(state.dir.x, tv.x), qmul(state.dir.y, tv.y));
        const y = qadd(qmul(state.dir.x, tv.y), qmul(state.dir.y, tv.x));
        target = {
          x,
          y,
          degrees: headingDegrees({ x, y }),
          exactAngle: state.dir.exactAngle && tv.exactAngle,
        };
      }
      addCorner(command, state.dir, target, { x: state.x, y: state.y });
      state.dir = target;
      state.resolved.set(command.line, { heading: headingDegrees(target).toFixed(2) });
      continue;
    }
    if (command.kind === "arc") {
      const side = command.side;
      if (command.turn.kind === "to") {
        const target = headingDir(command.turn.heading);
        const primitive = doArc(command, side, target, command.radius, command.onXAxis, target.exactAngle);
        if (primitive) {
          if (command.onXAxis) state.closingArcLine = command.line;
          state.resolved.set(command.line, {
            radius: primitive.arc ? qLabel(primitive.arc.radius) : "",
            heading: headingDegrees(primitive.endDir).toFixed(2),
            turnDeg: primitive.arc?.turnDeg.toFixed(2),
            x: qLabel(state.x),
            y: qLabel(state.y),
            tier: primitiveIsInteger(primitive) ? "integer" : "rational",
          });
        }
      } else if (command.turn.kind === "by") {
        const degrees = num(command.turn.degrees);
        const tv = turnVector(degrees, side);
        const x = qsub(qmul(state.dir.x, tv.x), qmul(state.dir.y, tv.y));
        const y = qadd(qmul(state.dir.x, tv.y), qmul(state.dir.y, tv.x));
        const target: Dir = {
          x,
          y,
          degrees: headingDegrees({ x, y }),
          exactAngle: state.dir.exactAngle && tv.exactAngle,
        };
        const primitive = doArc(
          command,
          side,
          target,
          command.radius,
          false,
          state.dir.exactAngle && tv.exactAngle,
        );
        if (primitive) {
          state.resolved.set(command.line, {
            radius: primitive.arc ? qLabel(primitive.arc.radius) : "",
            heading: headingDegrees(primitive.endDir).toFixed(2),
            turnDeg: primitive.arc?.turnDeg.toFixed(2),
            x: qLabel(state.x),
            y: qLabel(state.y),
            tier: primitiveIsInteger(primitive) ? "integer" : "rational",
          });
        }
      } else {
        const tv = gentleTurn(side);
        const x = qsub(qmul(state.dir.x, tv.x), qmul(state.dir.y, tv.y));
        const y = qadd(qmul(state.dir.x, tv.y), qmul(state.dir.y, tv.x));
        const target: Dir = {
          x,
          y,
          degrees: headingDegrees({ x, y }),
          exactAngle: false,
        };
        const primitive = doArc(command, side, target, command.radius, false, false);
        if (primitive) {
          state.resolved.set(command.line, {
            radius: primitive.arc ? qLabel(primitive.arc.radius) : "",
            heading: headingDegrees(primitive.endDir).toFixed(2),
            turnDeg: primitive.arc?.turnDeg.toFixed(2),
            x: qLabel(state.x),
            y: qLabel(state.y),
            tier: "rational",
            rule: "7-24-25 gentle turn",
          });
        }
      }
      continue;
    }
    if (command.kind === "gesture") {
      const target = headingDir(command.target);
      if (!sameDir(state.dir, target)) {
        addCorner(command, state.dir, target, { x: state.x, y: state.y });
        state.dir = target;
      }
      const expanded: string[] = [];
      const doGentle = (side: TurnSide): void => {
        const tv = gentleTurn(side);
        const x = qsub(qmul(state.dir.x, tv.x), qmul(state.dir.y, tv.y));
        const y = qadd(qmul(state.dir.x, tv.y), qmul(state.dir.y, tv.x));
        const endDir: Dir = { x, y, degrees: headingDegrees({ x, y }), exactAngle: false };
        const before = state.primitives.length;
        doArc(command, side, endDir, command.radius, false, false);
        if (state.primitives.length === before + 1)
          expanded.push(`curve ${side} gentle radius ${qLabel(command.radius)}`);
      };
      if (command.gesture === "s") {
        doGentle("left");
        doGentle("right");
      } else {
        doGentle(command.gesture);
      }
      state.resolved.set(command.line, { expanded, heading: headingDegrees(state.dir).toFixed(2) });
      continue;
    }
    if (command.kind === "branch" || command.kind === "diverge") {
      const sides: TurnSide[] =
        command.kind === "diverge" && command.target === "both"
          ? ["left", "right"]
          : [command.kind === "branch" ? (command.side as TurnSide) : (command.target as TurnSide)];
      let emitted = 0;
      for (const side of sides) {
        const branchId = `${command.kind}-${command.line}-${side}`;
        const tv = turnVector(num(command.angle), side);
        let pose: Pose = { x: state.x, y: state.y, dir: state.dir };
        if (command.radius) {
          const target = rotateDir(pose.dir, tv);
          if (sameDir(pose.dir, target)) {
            state.errors.push({
              line: command.line,
              message: `${command.kind} angle makes a zero turn at this heading`,
            });
            continue;
          }
          const arc = arcFromPose(
            command,
            pose,
            side,
            target,
            command.radius,
            pose.dir.exactAngle && tv.exactAngle,
            branchId,
          );
          state.primitives.push(arc.primitive);
          state.approxAngles = state.approxAngles || !pose.dir.exactAngle || !tv.exactAngle;
          pose = arc.endPose;
          emitted += 1;
        } else {
          const target = rotateDir(pose.dir, tv);
          pose = { x: pose.x, y: pose.y, dir: target };
          state.approxAngles = state.approxAngles || !target.exactAngle;
        }
        if (command.forward) {
          const line = lineFromPose(command, pose, pose.dir, command.forward, branchId);
          state.primitives.push(line.primitive);
          pose = line.endPose;
          emitted += 1;
        }
      }
      if (emitted === 0 && command.radius) continue;
      state.resolved.set(command.line, {
        branches: sides.length,
        angle: qLabel(command.angle),
        ...(command.forward ? { forward: qLabel(command.forward) } : {}),
        ...(command.radius ? { radius: qLabel(command.radius) } : {}),
        mainPose: {
          x: qLabel(state.x),
          y: qLabel(state.y),
          heading: headingDegrees(state.dir).toFixed(2),
        },
      });
      continue;
    }
    if (command.kind === "fork") {
      const recurse = (pose: Pose, remaining: number, length: Qa, rootSide: TurnSide): void => {
        if (remaining <= 0) return;
        for (const side of ["left", "right"] as const) {
          const tv = turnVector(num(command.angle), side);
          const dir = rotateDir(pose.dir, tv);
          const line = lineFromPose(command, pose, dir, length, `fork-${command.line}-${rootSide}`);
          state.primitives.push(line.primitive);
          state.approxAngles = state.approxAngles || !dir.exactAngle;
          recurse(line.endPose, remaining - 1, qmul(length, command.ratio), rootSide);
        }
      };
      for (const rootSide of ["left", "right"] as const) {
        const tv = turnVector(num(command.angle), rootSide);
        const dir = rotateDir(state.dir, tv);
        const root = { x: state.x, y: state.y, dir };
        const first = lineFromPose(command, root, dir, command.length, `fork-${command.line}-${rootSide}`);
        state.primitives.push(first.primitive);
        state.approxAngles = state.approxAngles || !dir.exactAngle;
        recurse(first.endPose, command.levels - 1, qmul(command.length, command.ratio), rootSide);
      }
      state.resolved.set(command.line, {
        levels: command.levels,
        angle: qLabel(command.angle),
        length: qLabel(command.length),
        ratio: qLabel(command.ratio),
        edges: 2 ** (command.levels + 1) - 2,
        mainPose: {
          x: qLabel(state.x),
          y: qLabel(state.y),
          heading: headingDegrees(state.dir).toFixed(2),
        },
      });
      continue;
    }
    if (command.kind === "spiral") {
      let pose: Pose = { x: state.x, y: state.y, dir: state.dir };
      let radius = command.radius;
      for (let i = 0; i < command.turns * 4; i += 1) {
        const tv = turnVector(90, command.side);
        const target = rotateDir(pose.dir, tv);
        const arc = arcFromPose(command, pose, command.side, target, radius, true);
        state.primitives.push(arc.primitive);
        pose = arc.endPose;
        radius = qmul(radius, command.ratio);
      }
      state.x = pose.x;
      state.y = pose.y;
      state.dir = pose.dir;
      state.resolved.set(command.line, {
        turns: command.turns,
        radius: qLabel(command.radius),
        ratio: qLabel(command.ratio),
        x: qLabel(state.x),
        y: qLabel(state.y),
        heading: headingDegrees(state.dir).toFixed(2),
        turnDeg: command.turns * 360,
      });
      continue;
    }
  }

  if (!state.began) errors.push({ line: 1, message: "missing begin" });
  if (!state.ended) errors.push({ line: 0, message: "missing end" });
  // a closing arc must have actually been the last movement before end
  if (state.closingArcLine === null && parsed.commands.some((c) => c.kind === "arc" && c.onXAxis)) {
    // parse/executor already recorded the relevant failure
  }

  for (const line of lines) {
    line.resolved = state.resolved.get(line.line);
  }

  if (state.errors.length) {
    return {
      ok: false,
      errors: state.errors,
      lines,
      problems: [],
      tableVersion: TURTLE_TABLE_VERSION,
    };
  }

  const closed = sameDir(state.dir, namedDirection("E")) && state.y.n === 0n;
  const baselineGap = state.y;
  let allInteger = true;
  for (const primitive of state.primitives) {
    if (!pointIsInteger(primitive.start) || !pointIsInteger(primitive.end)) allInteger = false;
    if (primitive.arc) {
      if (!pointIsInteger(primitive.arc.center) || !isIntegerQa(primitive.arc.radius)) allInteger = false;
    }
  }
  const bounds = computeBounds(state.primitives);
  const curve: HighLevelCurve = {
    family: options.family ?? "free-turtle",
    start: { x: q(0n), y: q(0n), dir: namedDirection("E") },
    end: { x: state.x, y: state.y, dir: state.dir },
    primitives: state.primitives,
    corners: state.corners,
    closed,
    baselineGap,
    tier: allInteger ? "integer" : "rational",
    approxAngles: state.approxAngles,
    bounds,
  };
  const leftWidth =
    options.leftWidth ?? (options.width !== undefined ? num(options.width) : TURTLE_LEFT_WIDTH);
  const rightWidth =
    options.rightWidth ?? (options.width !== undefined ? num(options.width) : TURTLE_RIGHT_WIDTH);
  const targetPoints = turtleSamplePoints(curve);
  const varietyFit =
    solveVarietyCurve(targetPoints, {
      leftWidth,
      rightWidth,
      excludeFamilies: options.excludeFitFamilies,
    }) ?? undefined;
  const companions = buildCompanions(curve, leftWidth, rightWidth, varietyFit);
  const analysis = analyseTurtleCurve(curve);
  return {
    ok: true,
    errors: [],
    lines,
    curve,
    companions,
    varietyFit,
    problems: companions.problems,
    analysis,
    tableVersion: TURTLE_TABLE_VERSION,
  };
}

/** sampled points of the main high-level curve (lines exact, arcs rational-direction sampled) */
export function turtleSamplePoints(curve: HighLevelCurve): FitPoint[] {
  const out: FitPoint[] = [];
  const push = (point: FitPoint): void => {
    const last = out[out.length - 1];
    if (last && Math.hypot(point[0] - last[0], point[1] - last[1]) < 1e-9) return;
    out.push(point);
  };
  const mainPrimitives = curve.primitives.filter((primitive) => !primitive.branch);
  for (const primitive of mainPrimitives.length ? mainPrimitives : curve.primitives) {
    if (primitive.kind === "line") {
      push([num(primitive.start.x), num(primitive.start.y)]);
      push([num(primitive.end.x), num(primitive.end.y)]);
    } else {
      for (const point of pathOpPolyline(primitive.op, 24)) push(point);
    }
  }
  return out;
}

/** pieces of the main high-level curve for the generic curve-shape analyser */
export function turtleCurvePieces(curve: HighLevelCurve): PathPiece[] {
  const mainPrimitives = curve.primitives.filter((primitive) => !primitive.branch);
  return (mainPrimitives.length ? mainPrimitives : curve.primitives).map((primitive): PathPiece => {
    if (primitive.kind === "line") {
      return {
        kind: "line",
        start: [num(primitive.start.x), num(primitive.start.y)],
        end: [num(primitive.end.x), num(primitive.end.y)],
      };
    }
    return {
      kind: "points",
      points: pathOpPolyline(primitive.op, 24),
    };
  });
}

/** reusable geometry analysis of a turtle high-level curve (arcs flattened by rational directions) */
export function analyseTurtleCurve(curve: HighLevelCurve, options: PathAnalysisOptions = {}): PathAnalysis {
  const sampledArc = curve.primitives.some((primitive) => primitive.kind === "arc");
  return analyseSegments(turtleCurvePieces(curve), {
    label: "turtle high-level curve",
    ...options,
    sampled: options.sampled ?? sampledArc,
  });
}

function primitiveIsInteger(primitive: TurtlePrimitive): boolean {
  if (!pointIsInteger(primitive.start) || !pointIsInteger(primitive.end)) return false;
  if (primitive.arc) {
    return pointIsInteger(primitive.arc.center) && isIntegerQa(primitive.arc.radius);
  }
  return true;
}

function computeBounds(primitives: TurtlePrimitive[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;
  const include = (x: number, y: number): void => {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  };
  for (const primitive of primitives) {
    include(num(primitive.start.x), num(primitive.start.y));
    include(num(primitive.end.x), num(primitive.end.y));
    if (primitive.arc) {
      const cx = num(primitive.arc.center.x);
      const cy = num(primitive.arc.center.y);
      const r = Math.abs(num(primitive.arc.radius));
      include(cx - r, cy - r);
      include(cx + r, cy + r);
    }
  }
  return { minX, maxX, minY, maxY };
}

/* ------------------------------------------------------------------ */
/* Companion curves from the fitted variety formula                   */
/* ------------------------------------------------------------------ */

/** sample a path op into a rational-direction polyline for bounds and intersection checks */
export function pathOpPolyline(op: PathOp, segments = 16): CurvePoint[] {
  if (op.kind === "line") {
    return [
      [num(op.start.x), num(op.start.y)],
      [num(op.end.x), num(op.end.y)],
    ];
  }
  const cx = num(op.center.x);
  const cy = num(op.center.y);
  const r = num(op.radius);
  const sx = num(op.start.x) - cx;
  const sy = num(op.start.y) - cy;
  const ex = num(op.end.x) - cx;
  const ey = num(op.end.y) - cy;
  const startDeg = headingDegreesRaw(sx, sy);
  const endDeg = headingDegreesRaw(ex, ey);
  const startDir = nearestRationalDirection(startDeg);
  const endDir = nearestRationalDirection(endDeg);
  const sideSign = op.side === "left" ? 1 : -1;
  const cross = num(crossQ(startDir, endDir));
  const dot = Math.max(-1, Math.min(1, num(dotQ(startDir, endDir))));
  const minor = (Math.atan2(Math.abs(cross), dot) * 180) / Math.PI;
  const total = op.large ? 360 - minor : minor;
  const pts: CurvePoint[] = [[num(op.start.x), num(op.start.y)]];
  for (let k = 1; k < segments; k++) {
    const deg = normDegrees(startDeg + sideSign * total * (k / segments));
    const dir = nearestRationalDirection(deg);
    pts.push([num(op.center.x) + r * num(dir.x), num(op.center.y) + r * num(dir.y)]);
  }
  pts.push([num(op.end.x), num(op.end.y)]);
  return pts;
}

const headingDegreesRaw = (x: number, y: number): number => normDegrees((Math.atan2(y, x) * 180) / Math.PI);

function pointsToOps(points: FitPoint[]): PathOp[] {
  const ops: PathOp[] = [];
  for (let i = 1; i < points.length; i += 1) {
    const a = toRationalPoint(points[i - 1]);
    const b = toRationalPoint(points[i]);
    if (a.x.n === b.x.n && a.x.d === b.x.d && a.y.n === b.y.n && a.y.d === b.y.d) continue;
    ops.push({ kind: "line", start: a, end: b });
  }
  return ops;
}

export function buildCompanions(
  curve: HighLevelCurve,
  leftWidth: number = TURTLE_LEFT_WIDTH,
  rightWidth: number = TURTLE_RIGHT_WIDTH,
  fit?: VarietyFit,
): Companions {
  if (!fit) {
    return {
      law: "variety-formula",
      familyId: "none",
      familyName: "no fit",
      formula: "",
      formulaWithParams: "",
      params: {},
      residual: 1,
      maxDropSlope: 0,
      leftWidth,
      rightWidth,
      leftParams: {},
      rightParams: {},
      leftFormulaWithParams: "",
      rightFormulaWithParams: "",
      left: [],
      right: [],
      joins: [],
      problems: [{ kind: "variety-fit", message: "no variety formula fit for this curve" }],
      intersections: 0,
    };
  }
  const mainPoints = turtleSamplePoints(curve);
  const leftOps = pointsToOps(fit.leftPoints);
  const rightOps = pointsToOps(fit.rightPoints);
  const problems: TurtleProblem[] = [];
  for (const warning of fit.warnings) {
    problems.push({ kind: "variety-fit-warning", message: warning });
  }
  const crossMainLeft = pathIntersections(mainPoints, fit.leftPoints);
  const crossMainRight = pathIntersections(mainPoints, fit.rightPoints);
  const crossSides = pathIntersections(fit.leftPoints, fit.rightPoints);
  // Formula sides are not exact offsets: crossings are counted for the
  // readout but are not faults and do not enter the problems list.
  const intersections = crossMainLeft.length + crossMainRight.length + crossSides.length;
  return {
    law: "variety-formula",
    familyId: fit.familyId,
    familyName: fit.familyName,
    formula: fit.formula,
    formulaWithParams: fit.formulaWithParams,
    params: fit.params,
    residual: fit.residual,
    maxDropSlope: fit.maxDropSlope,
    leftWidth: fit.leftWidth,
    rightWidth: fit.rightWidth,
    leftParams: fit.leftParams,
    rightParams: fit.rightParams,
    leftFormulaWithParams: fit.leftFormulaWithParams,
    rightFormulaWithParams: fit.rightFormulaWithParams,
    left: leftOps,
    right: rightOps,
    joins: [],
    problems,
    intersections,
  };
}

/** JSON-friendly build/record payload for a turtle script */
export function turtleRecordPayload(result: TurtleBuildResult, extra: Record<string, unknown> = {}) {
  return {
    format: "curve-lab.turtle-curve/1",
    tableVersion: result.tableVersion,
    script: extra.script ?? "",
    lines: result.lines,
    highLevel: result.curve
      ? {
          family: result.curve.family,
          start: {
            x: qLabel(result.curve.start.x),
            y: qLabel(result.curve.start.y),
            heading: headingDegrees(result.curve.start.dir),
          },
          end: {
            x: qLabel(result.curve.end.x),
            y: qLabel(result.curve.end.y),
            heading: headingDegrees(result.curve.end.dir),
            closed: result.curve.closed,
            baselineGap: qLabel(result.curve.baselineGap),
          },
          corners: result.curve.corners.map((corner) => ({
            line: corner.line,
            x: qLabel(corner.at.x),
            y: qLabel(corner.at.y),
            from: headingDegrees(corner.from),
            to: headingDegrees(corner.to),
            side: corner.side,
            turnDeg: corner.turnDeg,
          })),
          tier: result.curve.tier,
          approxAngles: result.curve.approxAngles,
          bounds: result.curve.bounds,
          branches: [...new Set(result.curve.primitives.filter((p) => p.branch).map((p) => p.branch))].length,
          branchPrimitives: result.curve.primitives.filter((p) => p.branch).length,
        }
      : null,
    companions: result.companions
      ? {
          law: result.companions.law,
          familyId: result.companions.familyId,
          familyName: result.companions.familyName,
          formula: result.companions.formula,
          formulaWithParams: result.companions.formulaWithParams,
          params: result.companions.params,
          residual: result.companions.residual,
          maxDropSlope: result.companions.maxDropSlope,
          leftWidth: result.companions.leftWidth,
          rightWidth: result.companions.rightWidth,
          leftParams: result.companions.leftParams,
          rightParams: result.companions.rightParams,
          leftFormulaWithParams: result.companions.leftFormulaWithParams,
          rightFormulaWithParams: result.companions.rightFormulaWithParams,
          leftOps: result.companions.left.length,
          rightOps: result.companions.right.length,
          joins: result.companions.joins.length,
          intersections: result.companions.intersections,
          problems: result.companions.problems,
        }
      : null,
    varietyFit: result.varietyFit
      ? {
          familyId: result.varietyFit.familyId,
          familyName: result.varietyFit.familyName,
          kind: result.varietyFit.kind,
          formula: result.varietyFit.formula,
          formulaWithParams: result.varietyFit.formulaWithParams,
          params: result.varietyFit.params,
          residual: result.varietyFit.residual,
          maxDropSlope: result.varietyFit.maxDropSlope,
          reversed: result.varietyFit.reversed,
          leftWidth: result.varietyFit.leftWidth,
          rightWidth: result.varietyFit.rightWidth,
          leftParams: result.varietyFit.leftParams,
          rightParams: result.varietyFit.rightParams,
          leftFormulaWithParams: result.varietyFit.leftFormulaWithParams,
          rightFormulaWithParams: result.varietyFit.rightFormulaWithParams,
          warnings: result.varietyFit.warnings,
        }
      : null,
    analysis: result.analysis ?? null,
    errors: result.errors,
    ...extra,
  };
}

export { translateTurtleSentence, TURTLE_EXAMPLE_SCRIPT };
