/**
 * app/src/lib/path-analysis.ts — reusable geometry analysis for any path:
 * polylines of tiny lines (Hershey strokes), cubic/quadratic Bézier chains,
 * mixed segments, and compound multi-stroke shapes.
 *
 * The module is deliberately independent of the turtle, variety and page
 * layers. It takes plain number points and segments, flattens curves by a
 * stated sample count, and reports the same measures for every input kind:
 * bounds, length, chord/bend, area and centroid, self-intersections (crossing
 * pairs, not places), turning, corners and curvature. Inputs that are straight
 * polylines are marked `polyline`; any curve sampled into points is `sampled`.
 */

import { crossingHits } from "./crossings.ts";

export type Point = [number, number];

export interface CubicSpan {
  p0: Point;
  c1: Point;
  c2: Point;
  p3: Point;
}

export type PathPiece =
  | { kind: "points"; points: Point[] }
  | { kind: "line"; start: Point; end: Point }
  | { kind: "quadratic"; p0: Point; control: Point; p1: Point }
  | { kind: "cubic"; span: CubicSpan };

export interface PathInput {
  label?: string;
  /** optional piece list; pieces are joined in order */
  pieces?: PathPiece[];
  /** shorthand: polyline of tiny line segments (Hershey strokes) */
  points?: Point[];
  /** shorthand: connected chain of cubic Béziers */
  cubics?: CubicSpan[];
  /** close the path explicitly, otherwise equal endpoints close automatically */
  closed?: boolean;
  /** mark inputs already sampled from arcs/other curves */
  sampled?: boolean;
}

export interface PathAnalysisOptions {
  samplesPerCurve?: number;
  cornerThresholdDeg?: number;
  closed?: boolean;
  label?: string;
  sampled?: boolean;
}

export interface PathBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  diagonal: number;
}

export interface PathAnalysis {
  label?: string;
  sourceKind: "polyline" | "cubic-chain" | "mixed";
  method: "polyline" | "sampled";
  pieceCount: number;
  pointCount: number;
  closed: boolean;
  closureGap: number;
  length: number;
  chord: number;
  bend: number;
  bounds: PathBounds;
  /** shoelace signed area; for an open path the closing chord is included */
  signedArea: number;
  area: number;
  areaIsClosed: boolean;
  centroid: Point;
  selfIntersections: number;
  selfIntersectionPoints: Point[];
  meetingPoints: number;
  totalTurningDeg: number;
  netTurningDeg: number;
  corners: number;
  maxTurnDeg: number;
  curvatureMax: number | null;
  curvatureMedian: number;
  discontinuities: number;
  warnings: string[];
}

export interface CompoundPathAnalysis {
  label?: string;
  paths: PathAnalysis[];
  pathCount: number;
  pieceCount: number;
  pointCount: number;
  closedPaths: number;
  bounds: PathBounds;
  totalLength: number;
  totalArea: number;
  selfIntersections: number;
  totalTurningDeg: number;
  method: "polyline" | "sampled";
  warnings: string[];
}

const EMPTY_BOUNDS: PathBounds = {
  minX: 0,
  minY: 0,
  maxX: 0,
  maxY: 0,
  width: 0,
  height: 0,
  diagonal: 0,
};

const round = (value: number, places = 6): number => {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
};

const cubicAtPoint = (span: CubicSpan, t: number): Point => {
  const u = 1 - t;
  const b0 = u * u * u;
  const b1 = 3 * u * u * t;
  const b2 = 3 * u * t * t;
  const b3 = t * t * t;
  return [
    b0 * span.p0[0] + b1 * span.c1[0] + b2 * span.c2[0] + b3 * span.p3[0],
    b0 * span.p0[1] + b1 * span.c1[1] + b2 * span.c2[1] + b3 * span.p3[1],
  ];
};

const dist = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

const samePoint = (a: Point, b: Point, eps = 1e-9): boolean => dist(a, b) <= eps;

const quadraticAt = (p0: Point, c: Point, p1: Point, t: number): Point => {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]];
};

interface Flattened {
  sourceKind: PathAnalysis["sourceKind"];
  pieces: PathPiece[];
  points: Point[];
  discontinuities: number;
  sampled: boolean;
  warnings: string[];
}

function normaliseInput(input: PathInput | Point[] | CubicSpan[]): PathInput {
  if (Array.isArray(input)) {
    if (!input.length) return { points: [] };
    const first = input[0];
    if (Array.isArray(first)) return { points: input as Point[] };
    return { cubics: input as CubicSpan[] };
  }
  return input;
}

function flattenInput(inputLike: PathInput | Point[] | CubicSpan[], options: PathAnalysisOptions): Flattened {
  const input = normaliseInput(inputLike);
  const samples = Math.max(2, Math.floor(options.samplesPerCurve ?? 24));
  let pieces: PathPiece[];
  let sourceKind: PathAnalysis["sourceKind"];
  if (input.pieces?.length) {
    pieces = input.pieces;
    sourceKind = pieces.every((piece) => piece.kind === "points" || piece.kind === "line")
      ? "polyline"
      : "mixed";
  } else if (input.cubics?.length) {
    pieces = input.cubics.map((span) => ({ kind: "cubic", span }) as PathPiece);
    sourceKind = "cubic-chain";
  } else {
    pieces = [{ kind: "points", points: input.points ?? [] }];
    sourceKind = "polyline";
  }
  const points: Point[] = [];
  let discontinuities = 0;
  const warnings: string[] = [];
  let sampled = Boolean(options.sampled ?? input.sampled);
  const tolerance = 1e-7;
  const pushPoint = (point: Point): void => {
    const last = points[points.length - 1];
    if (last && samePoint(last, point, 1e-12)) return;
    points.push(point);
  };
  const appendPieceStart = (start: Point): void => {
    if (!points.length) pushPoint(start);
    else if (!samePoint(points[points.length - 1], start, tolerance)) {
      discontinuities += 1;
      pushPoint(start);
    }
  };
  for (const piece of pieces) {
    if (piece.kind === "points") {
      const clean = piece.points.filter((point) => point.length === 2 && point.every(Number.isFinite));
      if (!clean.length) continue;
      appendPieceStart(clean[0]);
      for (let i = 1; i < clean.length; i += 1) {
        if (!samePoint(clean[i - 1], clean[i], 1e-12)) {
          if (i > 1 && samePoint(clean[i - 1], clean[i], tolerance)) continue;
          pushPoint(clean[i]);
        }
      }
    } else if (piece.kind === "line") {
      appendPieceStart(piece.start);
      pushPoint(piece.end);
    } else if (piece.kind === "quadratic") {
      sampled = true;
      appendPieceStart(piece.p0);
      for (let k = 1; k <= samples; k += 1) {
        pushPoint(quadraticAt(piece.p0, piece.control, piece.p1, k / samples));
      }
    } else {
      sampled = true;
      appendPieceStart(piece.span.p0);
      for (let k = 1; k <= samples; k += 1) {
        pushPoint(cubicAtPoint(piece.span, k / samples));
      }
    }
  }
  if (!points.length) warnings.push("empty path");
  return { sourceKind, pieces, points, discontinuities, sampled, warnings };
}

function computeBounds(points: Point[]): PathBounds {
  if (!points.length) return { ...EMPTY_BOUNDS };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  const width = maxX - minX;
  const height = maxY - minY;
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    diagonal: Math.hypot(width, height),
  };
}

function pathLength(points: Point[], closed: boolean): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) total += dist(points[i - 1], points[i]);
  if (closed && points.length > 1 && !samePoint(points[0], points[points.length - 1], 1e-9)) {
    total += dist(points[points.length - 1], points[0]);
  }
  return total;
}

function polygonStats(points: Point[]): { signedArea: number; centroid: Point } {
  if (points.length < 3) {
    if (!points.length) return { signedArea: 0, centroid: [0, 0] };
    const cx = points.reduce((sum, point) => sum + point[0], 0) / points.length;
    const cy = points.reduce((sum, point) => sum + point[1], 0) / points.length;
    return { signedArea: 0, centroid: [cx, cy] };
  }
  let twiceArea = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < points.length; i += 1) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[(i + 1) % points.length];
    const cross = x0 * y1 - x1 * y0;
    twiceArea += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  const signedArea = twiceArea / 2;
  if (Math.abs(twiceArea) < 1e-12) {
    const mx = points.reduce((sum, point) => sum + point[0], 0) / points.length;
    const my = points.reduce((sum, point) => sum + point[1], 0) / points.length;
    return { signedArea, centroid: [mx, my] };
  }
  return { signedArea, centroid: [cx / (3 * twiceArea), cy / (3 * twiceArea)] };
}

interface TurningStats {
  totalTurningDeg: number;
  netTurningDeg: number;
  corners: number;
  maxTurnDeg: number;
}

function turningStats(points: Point[], closed: boolean, thresholdDeg: number): TurningStats {
  const pts =
    closed && points.length > 2 && samePoint(points[0], points[points.length - 1], 1e-9)
      ? points.slice(0, -1)
      : points;
  let total = 0;
  let net = 0;
  let corners = 0;
  let maxTurn = 0;
  const count = pts.length;
  if (count < 3) return { totalTurningDeg: 0, netTurningDeg: 0, corners: 0, maxTurnDeg: 0 };
  const start = closed ? 0 : 1;
  const end = closed ? count : count - 1;
  for (let i = start; i < end; i += 1) {
    const prev = pts[(i - 1 + count) % count];
    const cur = pts[i];
    const next = pts[(i + 1) % count];
    const ax = cur[0] - prev[0];
    const ay = cur[1] - prev[1];
    const bx = next[0] - cur[0];
    const by = next[1] - cur[1];
    if (Math.hypot(ax, ay) < 1e-12 || Math.hypot(bx, by) < 1e-12) continue;
    const cross = ax * by - ay * bx;
    const dot = ax * bx + ay * by;
    const angle = (Math.atan2(cross, dot) * 180) / Math.PI;
    total += Math.abs(angle);
    net += angle;
    if (Math.abs(angle) >= thresholdDeg) corners += 1;
    maxTurn = Math.max(maxTurn, Math.abs(angle));
  }
  return { totalTurningDeg: total, netTurningDeg: net, corners, maxTurnDeg: maxTurn };
}

function curvatureStats(
  points: Point[],
  scale: number,
): { curvatureMax: number | null; curvatureMedian: number } {
  const values: number[] = [];
  for (let i = 1; i < points.length - 1; i += 1) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const a = dist(p0, p1);
    const b = dist(p1, p2);
    const c = dist(p2, p0);
    if (a * b * c < 1e-12) continue;
    const cross = Math.abs((p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0]));
    values.push((2 * cross) / (a * b * c));
  }
  if (!values.length) return { curvatureMax: 0, curvatureMedian: 0 };
  const median = [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
  const max = Math.max(...values);
  const scaledMedian = scale > 0 ? median * scale : median;
  const scaledMax = scale > 0 ? max * scale : max;
  return {
    curvatureMax: scaledMax > 1e6 ? null : scaledMax,
    curvatureMedian: scaledMedian,
  };
}

function crossingSummary(points: Point[]): {
  selfIntersections: number;
  points: Point[];
  meetingPoints: number;
} {
  const hits = crossingHits(points);
  const unique = new Set(hits.map((hit) => `${Math.round(hit.x * 1000)},${Math.round(hit.y * 1000)}`));
  return {
    selfIntersections: hits.length,
    points: hits.map((hit) => [hit.x, hit.y] as Point),
    meetingPoints: unique.size,
  };
}

export function analysePath(
  inputLike: PathInput | Point[] | CubicSpan[],
  options: PathAnalysisOptions = {},
): PathAnalysis {
  const input = normaliseInput(inputLike);
  const flattened = flattenInput(input, options);
  const points = [...flattened.points];
  const warnings = [...flattened.warnings];
  const initialBounds = computeBounds(points);
  const closesByEnds =
    points.length > 2 &&
    samePoint(points[0], points[points.length - 1], Math.max(1e-9, initialBounds.diagonal * 1e-9));
  const closed = options.closed ?? input.closed ?? closesByEnds;
  if (closed && points.length > 2 && !samePoint(points[0], points[points.length - 1], 1e-9)) {
    points.push([points[0][0], points[0][1]]);
  }
  const bounds = computeBounds(points);
  const length = pathLength(points, closed);
  const chord = points.length > 1 ? dist(points[0], points[points.length - 1]) : 0;
  const bend = chord > 1e-12 ? length / chord : 0;
  const closureGap = points.length > 1 ? dist(points[0], points[points.length - 1]) : 0;
  const polygon = polygonStats(points);
  const threshold = options.cornerThresholdDeg ?? 25;
  const turns = turningStats(points, closed, threshold);
  const curvature = curvatureStats(points, bounds.diagonal || Math.max(bounds.width, bounds.height) || 1);
  const crossings = crossingSummary(points);
  const method: PathAnalysis["method"] =
    flattened.sampled || Boolean(options.sampled) ? "sampled" : "polyline";
  if (flattened.discontinuities > 0) {
    warnings.push(
      `${flattened.discontinuities} discontinuity point${flattened.discontinuities === 1 ? "" : "s"} between pieces`,
    );
  }
  return {
    label: options.label ?? input.label,
    sourceKind: flattened.sourceKind,
    method,
    pieceCount: flattened.pieces.length,
    pointCount: points.length,
    closed,
    closureGap: round(closureGap, 9),
    length: round(length, 6),
    chord: round(chord, 6),
    bend: round(bend, 6),
    bounds: {
      minX: round(bounds.minX, 6),
      minY: round(bounds.minY, 6),
      maxX: round(bounds.maxX, 6),
      maxY: round(bounds.maxY, 6),
      width: round(bounds.width, 6),
      height: round(bounds.height, 6),
      diagonal: round(bounds.diagonal, 6),
    },
    signedArea: round(polygon.signedArea, 6),
    area: round(Math.abs(polygon.signedArea), 6),
    areaIsClosed: closed,
    centroid: [round(polygon.centroid[0], 6), round(polygon.centroid[1], 6)],
    selfIntersections: crossings.selfIntersections,
    selfIntersectionPoints: crossings.points,
    meetingPoints: crossings.meetingPoints,
    totalTurningDeg: round(turns.totalTurningDeg, 4),
    netTurningDeg: round(turns.netTurningDeg, 4),
    corners: turns.corners,
    maxTurnDeg: round(turns.maxTurnDeg, 4),
    curvatureMax: curvature.curvatureMax === null ? null : round(curvature.curvatureMax, 6),
    curvatureMedian: round(curvature.curvatureMedian, 6),
    discontinuities: flattened.discontinuities,
    warnings,
  };
}

export function analysePolyline(points: Point[], options: PathAnalysisOptions = {}): PathAnalysis {
  return analysePath({ points, sampled: false }, { ...options, samplesPerCurve: 2 });
}

export function analyseCubicChain(spans: CubicSpan[], options: PathAnalysisOptions = {}): PathAnalysis {
  return analysePath({ cubics: spans, sampled: true }, options);
}

export function analyseSegments(pieces: PathPiece[], options: PathAnalysisOptions = {}): PathAnalysis {
  return analysePath({ pieces }, options);
}

export function analyseCompound(
  paths: Array<PathInput | Point[] | CubicSpan[]>,
  options: PathAnalysisOptions = {},
): CompoundPathAnalysis {
  const analyses = paths.map((path) => analysePath(path, options));
  const allPoints = analyses.flatMap((analysis) => {
    if (!analysis.bounds) return [];
    return [
      [analysis.bounds.minX, analysis.bounds.minY] as Point,
      [analysis.bounds.maxX, analysis.bounds.maxY] as Point,
    ];
  });
  const bounds = computeBounds(allPoints);
  const method = analyses.some((analysis) => analysis.method === "sampled") ? "sampled" : "polyline";
  const warnings = analyses.flatMap((analysis, index) =>
    analysis.warnings.map((warning) => `${analysis.label ?? `path ${index + 1}`}: ${warning}`),
  );
  return {
    label: options.label,
    paths: analyses,
    pathCount: analyses.length,
    pieceCount: analyses.reduce((sum, analysis) => sum + analysis.pieceCount, 0),
    pointCount: analyses.reduce((sum, analysis) => sum + analysis.pointCount, 0),
    closedPaths: analyses.filter((analysis) => analysis.closed).length,
    bounds: {
      minX: round(bounds.minX, 6),
      minY: round(bounds.minY, 6),
      maxX: round(bounds.maxX, 6),
      maxY: round(bounds.maxY, 6),
      width: round(bounds.width, 6),
      height: round(bounds.height, 6),
      diagonal: round(bounds.diagonal, 6),
    },
    totalLength: round(
      analyses.reduce((sum, analysis) => sum + analysis.length, 0),
      6,
    ),
    totalArea: round(
      analyses.reduce((sum, analysis) => sum + analysis.area, 0),
      6,
    ),
    selfIntersections: analyses.reduce((sum, analysis) => sum + analysis.selfIntersections, 0),
    totalTurningDeg: round(
      analyses.reduce((sum, analysis) => sum + analysis.totalTurningDeg, 0),
      4,
    ),
    method,
    warnings,
  };
}
