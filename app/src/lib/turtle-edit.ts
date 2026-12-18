/**
 * app/src/lib/turtle-edit.ts — selectable points on the turtle high-level curve
 * and the pure edit operations that rewrite one command line.
 *
 * Every primitive gets sample points (quarter, half, three-quarter and end).
 * A point remembers its primitive and fraction. Moving a line point rewrites
 * its `forward` length and heading; moving an arc point changes the arc radius
 * (more/less curve) or target heading (direction of travel). All changes are
 * written back into the numbered script text, and the rebuilt curve is the
 * source of truth. Closing arcs marked `on x-axis` are shown but not movable
 * because their radius is solved by the constraint.
 */

import { num } from "./exact-rational.ts";
import {
  buildTurtle,
  headingDegrees,
  nearestRationalDirection,
  type Dir,
  type HighLevelCurve,
  type TurtlePrimitive,
} from "./turtle-path.ts";

export interface TurtleEditPoint {
  id: string;
  primitiveIndex: number;
  line: number;
  fraction: number;
  role: "mid" | "end";
  x: number;
  y: number;
  kind: "line" | "arc";
  movable: boolean;
  reason?: string;
  side?: "left" | "right";
  radius?: number;
  length?: number;
  headingDeg: number;
  commandWord: string;
}

export interface TurtleEditOutcome {
  ok: boolean;
  script: string;
  message?: string;
}

const fmt = (value: number, places = 3): string => {
  const text = value.toFixed(places).replace(/\.?0+$/, "");
  return text === "" || text === "-0" ? "0" : text;
};

const normDeg = (deg: number): number => ((deg % 360) + 360) % 360;

const headingToken = (deg: number): string => {
  const normalized = normDeg(deg);
  if (Math.abs(normalized) < 1e-6 || Math.abs(normalized - 360) < 1e-6) return "E";
  if (Math.abs(normalized - 90) < 1e-6) return "N";
  if (Math.abs(normalized - 180) < 1e-6) return "W";
  if (Math.abs(normalized - 270) < 1e-6) return "S";
  return `${fmt(normalized, 3)}°`;
};

const pointFraction = (fraction: number): string => `f${Math.round(fraction * 100)}`;

function sampleArcPoint(primitive: TurtlePrimitive, fraction: number): [number, number] {
  if (!primitive.arc) return [num(primitive.end.x), num(primitive.end.y)];
  if (fraction >= 1) return [num(primitive.end.x), num(primitive.end.y)];
  const arc = primitive.arc;
  const s = arc.side === "left" ? 1 : -1;
  const startDeg = headingDegrees(arc.startDir);
  const deg = startDeg + s * arc.turnDeg * fraction;
  const dir: Dir = nearestRationalDirection(deg);
  const nx = -num(dir.y);
  const ny = num(dir.x);
  const r = num(arc.radius);
  return [num(arc.center.x) - s * r * nx, num(arc.center.y) - s * r * ny];
}

function sampleLinePoint(primitive: TurtlePrimitive, fraction: number): [number, number] {
  const x0 = num(primitive.start.x);
  const y0 = num(primitive.start.y);
  const x1 = num(primitive.end.x);
  const y1 = num(primitive.end.y);
  return [x0 + (x1 - x0) * fraction, y0 + (y1 - y0) * fraction];
}

/** all selectable points on the high-level curve (four per primitive) */
export function turtleEditPoints(curve: HighLevelCurve): TurtleEditPoint[] {
  const points: TurtleEditPoint[] = [];
  const fractions = [0.25, 0.5, 0.75, 1];
  curve.primitives.forEach((primitive, primitiveIndex) => {
    const isClosing = /on\s+x-axis/i.test(primitive.text);
    const isBranch = Boolean(primitive.branch);
    const word = primitive.text.trim().split(/\s+/)[0]?.toLowerCase() ?? "forward";
    for (const fraction of fractions) {
      const [x, y] =
        primitive.kind === "arc" ? sampleArcPoint(primitive, fraction) : sampleLinePoint(primitive, fraction);
      points.push({
        id: `p${primitiveIndex}-${pointFraction(fraction)}`,
        primitiveIndex,
        line: primitive.line,
        fraction,
        role: fraction >= 1 ? "end" : "mid",
        x,
        y,
        kind: primitive.kind,
        movable: !isClosing && !isBranch,
        reason: isBranch
          ? "this point is on a branch; edit the branch/diverge/fork command line"
          : isClosing
            ? "the closing arc is solved by on x-axis; edit an earlier point or command line"
            : undefined,
        side: primitive.arc?.side,
        radius: primitive.arc ? num(primitive.arc.radius) : undefined,
        length:
          primitive.kind === "line"
            ? typeof primitive.length === "number"
              ? primitive.length
              : num(primitive.length)
            : undefined,
        headingDeg:
          primitive.kind === "arc" && primitive.arc
            ? headingDegrees(primitive.arc.endDir)
            : headingDegrees(primitive.startDir),
        commandWord: word,
      });
    }
  });
  return points;
}

function replaceCommandLine(script: string, line: number, text: string): string {
  const lines = script.replace(/\r\n/g, "\n").split("\n");
  const index = line - 1;
  if (index < 0 || index >= lines.length) return script;
  const raw = lines[index];
  const indent = /^\s*/.exec(raw)?.[0] ?? "";
  const commentAt = raw.indexOf("#");
  const comment = commentAt >= 0 ? raw.slice(commentAt).trim() : "";
  lines[index] = `${indent}${text}${comment ? ` ${comment}` : ""}`;
  return lines.join("\n");
}

function locate(
  script: string,
  pointId: string,
):
  | {
      primitive: TurtlePrimitive;
      point: TurtleEditPoint;
      curve: HighLevelCurve;
    }
  | { error: string } {
  const result = buildTurtle(script);
  if (!result.ok || !result.curve) {
    return { error: result.errors[0]?.message ?? "the script has errors" };
  }
  const points = turtleEditPoints(result.curve);
  const point = points.find((candidate) => candidate.id === pointId);
  if (!point) return { error: `point ${pointId} is not on the current curve` };
  const primitive = result.curve.primitives[point.primitiveIndex];
  if (!primitive) return { error: `point ${pointId} has no primitive` };
  return { primitive, point, curve: result.curve };
}

function validateAndReturn(original: string, edited: string): TurtleEditOutcome {
  const built = buildTurtle(edited);
  if (!built.ok) {
    return {
      ok: false,
      script: original,
      message: built.errors[0]?.message ?? "the edited script has an error",
    };
  }
  return { ok: true, script: edited };
}

/** move a selected point by an arrow-key step. Lines move the endpoint exactly; arcs use heading/radius nudges too. */
export function moveTurtleEditPoint(
  script: string,
  pointId: string,
  dx: number,
  dy: number,
): TurtleEditOutcome {
  const found = locate(script, pointId);
  if ("error" in found) return { ok: false, script, message: found.error };
  const { primitive, point } = found;
  if (!point.movable) return { ok: false, script, message: point.reason ?? "this point is not movable" };
  if (primitive.kind === "line") {
    const sx = num(primitive.start.x);
    const sy = num(primitive.start.y);
    const targetX = point.x + dx;
    const targetY = point.y + dy;
    const f = point.fraction;
    const ex = sx + (targetX - sx) / f;
    const ey = sy + (targetY - sy) / f;
    const length = Math.hypot(ex - sx, ey - sy);
    if (!Number.isFinite(length) || length < 1e-6) {
      return { ok: false, script, message: "that move puts the segment endpoint on its start" };
    }
    const angle = normDeg((Math.atan2(ey - sy, ex - sx) * 180) / Math.PI);
    const text = `${point.commandWord} ${fmt(length)} ${headingToken(angle)}`;
    const edited = replaceCommandLine(script, point.line, text);
    return validateAndReturn(script, edited);
  }
  // Arcs: horizontal move turns the target heading, vertical move changes the radius.
  if (Math.abs(dx) >= Math.abs(dy)) {
    return setTurtlePointHeading(script, pointId, point.headingDeg + (dx >= 0 ? 2 : -2));
  }
  return nudgeTurtleCurve(script, pointId, dy >= 0 ? "more" : "less");
}

/** set the radius of an arc/curve primitive (smaller radius = more curve) */
export function setTurtlePointRadius(script: string, pointId: string, radius: number): TurtleEditOutcome {
  const found = locate(script, pointId);
  if ("error" in found) return { ok: false, script, message: found.error };
  const { primitive, point } = found;
  if (!point.movable) return { ok: false, script, message: point.reason ?? "this point is not movable" };
  if (primitive.kind !== "arc" || !primitive.arc) {
    return { ok: false, script, message: "a straight run has no radius or curvature" };
  }
  if (!Number.isFinite(radius) || radius <= 0)
    return { ok: false, script, message: "radius must be positive" };
  const word = point.commandWord === "curve" ? "curve" : "arc";
  const target = headingToken(headingDegrees(primitive.arc.endDir));
  const text = `${word} ${primitive.arc.side} to ${target} radius ${fmt(radius)}`;
  return validateAndReturn(script, replaceCommandLine(script, point.line, text));
}

/** more curve = smaller radius; less curve = larger radius */
export function nudgeTurtleCurve(
  script: string,
  pointId: string,
  direction: "more" | "less",
  factor = 0.85,
): TurtleEditOutcome {
  const found = locate(script, pointId);
  if ("error" in found) return { ok: false, script, message: found.error };
  const { primitive, point } = found;
  if (!point.movable) return { ok: false, script, message: point.reason ?? "this point is not movable" };
  if (primitive.kind !== "arc" || !primitive.arc) {
    return { ok: false, script, message: "a straight run has no curve amount; edit its direction or length" };
  }
  const r = num(primitive.arc.radius);
  return setTurtlePointRadius(script, pointId, direction === "more" ? r * factor : r / factor);
}

/** change the direction of travel: line heading or arc target heading in degrees */
export function setTurtlePointHeading(
  script: string,
  pointId: string,
  headingDeg: number,
): TurtleEditOutcome {
  const found = locate(script, pointId);
  if ("error" in found) return { ok: false, script, message: found.error };
  const { primitive, point } = found;
  if (!point.movable) return { ok: false, script, message: point.reason ?? "this point is not movable" };
  if (!Number.isFinite(headingDeg)) return { ok: false, script, message: "heading must be a number" };
  if (primitive.kind === "line") {
    const length = typeof primitive.length === "number" ? primitive.length : num(primitive.length);
    const text = `${point.commandWord} ${fmt(length)} ${headingToken(headingDeg)}`;
    return validateAndReturn(script, replaceCommandLine(script, point.line, text));
  }
  if (!primitive.arc) return { ok: false, script, message: "no arc on this point" };
  const text = `${point.commandWord === "curve" ? "curve" : "arc"} ${primitive.arc.side} to ${headingToken(
    headingDeg,
  )} radius ${fmt(num(primitive.arc.radius))}`;
  return validateAndReturn(script, replaceCommandLine(script, point.line, text));
}

/** flip an arc's turn side while keeping its target heading and radius */
export function setTurtlePointSide(
  script: string,
  pointId: string,
  side: "left" | "right",
): TurtleEditOutcome {
  const found = locate(script, pointId);
  if ("error" in found) return { ok: false, script, message: found.error };
  const { primitive, point } = found;
  if (!point.movable) return { ok: false, script, message: point.reason ?? "this point is not movable" };
  if (primitive.kind !== "arc" || !primitive.arc) {
    return { ok: false, script, message: "only an arc has a turn side" };
  }
  const text = `${point.commandWord === "curve" ? "curve" : "arc"} ${side} to ${headingToken(
    headingDegrees(primitive.arc.endDir),
  )} radius ${fmt(num(primitive.arc.radius))}`;
  return validateAndReturn(script, replaceCommandLine(script, point.line, text));
}

/** change a straight run's length, keeping its direction */
export function setTurtlePointLength(script: string, pointId: string, length: number): TurtleEditOutcome {
  const found = locate(script, pointId);
  if ("error" in found) return { ok: false, script, message: found.error };
  const { primitive, point } = found;
  if (!point.movable) return { ok: false, script, message: point.reason ?? "this point is not movable" };
  if (primitive.kind !== "line") return { ok: false, script, message: "only a straight run has a length" };
  if (!Number.isFinite(length) || length <= 0)
    return { ok: false, script, message: "length must be positive" };
  const text = `${point.commandWord} ${fmt(length)} ${headingToken(headingDegrees(primitive.startDir))}`;
  return validateAndReturn(script, replaceCommandLine(script, point.line, text));
}
