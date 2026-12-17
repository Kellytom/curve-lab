/**
 * app/src/lib/collision.ts — generic circle-arc and disk clearance and field coverage.
 *
 * The geometry is exact rational (Qa fractions) from `exact-rational.ts`; the
 * measure samples every circular arc into short chords (display and measurement
 * only, labelled sampled) and reports the smallest gap between any two entities.
 * A crossing shows as a gap below the floor.
 *
 * This module has no vine imports. It knows only shapes (circular arcs and
 * disks), entities (named sets of shapes with declared junction ports) and a
 * rectangular frame for the sampled field-coverage readout.
 */

import { num, type Qa } from "./exact-rational.ts";

export interface Vec2 {
  x: Qa;
  y: Qa;
}

export interface ArcShape {
  kind: "arc";
  id?: string;
  start: Vec2;
  end: Vec2;
  center: Vec2;
  radius: Qa;
  /** in the +y-up model: 1 = counterclockwise, 0 = clockwise */
  ccw: 0 | 1;
}

export interface DiskShape {
  kind: "disk";
  id?: string;
  center: Vec2;
  radius: Qa;
}

export type Shape = ArcShape | DiskShape;

export interface Entity {
  id: string;
  /** optional label such as "stroke", "leaf" or "berry" */
  kind?: string;
  shapes: Shape[];
  /** declared junction points shared with other entities */
  ports?: Vec2[];
  /** the owning entity for a berry/disk seat rule */
  owner?: string;
}

export interface ClearanceEntry {
  a: string;
  b: string;
  /** smallest distance between the inked shapes, model units */
  gap: number;
  /** where the closest approach happens, model coordinates */
  at: [number, number];
}

export interface ClearanceReport {
  minGap: number;
  /** every pair with its gap, sorted nearest first */
  pairs: ClearanceEntry[];
  /** pairs whose gap is below the stated floor */
  collisions: ClearanceEntry[];
  floor: number;
  entities: number;
}

export interface ClearanceOptions {
  floor?: number;
  spacing?: number;
  exclusion?: number;
}

export interface Frame {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface GridSpec {
  cols: number;
  rows: number;
}

export interface EmptyCell {
  col: number;
  row: number;
  x: number;
  y: number;
}

export interface EmptyPocket {
  size: number;
  cells: EmptyCell[];
  center: [number, number];
}

export interface CoverageOptions {
  /** dilation radius of the ink kernel in model units (default 12) */
  coverRadius?: number;
  /** fully covered when coveredFraction >= 1 - tolerance (default 0) */
  tolerance?: number;
  /** whether the shapes are pre-warp geometry (default true) */
  preWarp?: boolean;
  label?: string;
}

export interface CoverageReport {
  coveredFraction: number;
  emptyCells: EmptyCell[];
  largestEmptyPocket: EmptyPocket | null;
  sampleCount: number;
  grid: GridSpec;
  preWarp: boolean;
  label: string;
  coverRadius: number;
  tolerance: number;
  fullyCovered: boolean;
}

const samePoint = (a: Vec2, b: Vec2): boolean =>
  Math.abs(num(a.x) - num(b.x)) < 1e-6 && Math.abs(num(a.y) - num(b.y)) < 1e-6;

const samePointN = (ax: number, ay: number, bx: number, by: number): boolean =>
  Math.abs(ax - bx) < 1e-6 && Math.abs(ay - by) < 1e-6;

/** sample one circular arc into points at the requested spacing (model coordinates) */
export const arcSamples = (arc: ArcShape, spacing = 2.5): Array<[number, number]> => {
  const [sx, sy] = [num(arc.start.x), num(arc.start.y)];
  const [ex, ey] = [num(arc.end.x), num(arc.end.y)];
  const [cx, cy] = [num(arc.center.x), num(arc.center.y)];
  let a0 = Math.atan2(sy - cy, sx - cx);
  let a1 = Math.atan2(ey - cy, ex - cx);
  if (arc.ccw) {
    while (a1 <= a0) a1 += Math.PI * 2;
  } else {
    while (a1 >= a0) a1 -= Math.PI * 2;
  }
  const r = num(arc.radius);
  const length = Math.abs(a1 - a0) * r;
  const steps = Math.min(180, Math.max(8, Math.ceil(length / spacing)));
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const angle = a0 + (a1 - a0) * (i / steps);
    pts.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
  }
  return pts;
};

interface RawEntity {
  id: string;
  kind?: string;
  owner?: string;
  points: Array<[number, number]>;
  ports: Array<[number, number]>;
  radius: number;
}

const isEntity = (value: Shape | Entity): value is Entity => "shapes" in value;
const isShape = (value: Shape | Entity): value is Shape =>
  "kind" in value && (value.kind === "arc" || value.kind === "disk");

const toEntity = (value: Shape | Entity, fallbackId: string): Entity =>
  isEntity(value) ? value : { id: value.id ?? fallbackId, kind: value.kind, shapes: [value] };

const sampleEntity = (entity: Entity, spacing: number): RawEntity => {
  const points: Array<[number, number]> = [];
  let radius = 0;
  for (const shape of entity.shapes) {
    if (shape.kind === "arc") {
      points.push(...arcSamples(shape, spacing));
    } else {
      points.push([num(shape.center.x), num(shape.center.y)]);
      radius = Math.max(radius, num(shape.radius));
    }
  }
  const ports = (entity.ports ?? []).map((p): [number, number] => [num(p.x), num(p.y)]);
  return { id: entity.id, kind: entity.kind, owner: entity.owner, points, ports, radius };
};

const nearPort = (p: [number, number], list: Array<[number, number]>, r: number): boolean => {
  for (const q of list) {
    const dx = p[0] - q[0];
    const dy = p[1] - q[1];
    if (dx * dx + dy * dy <= r * r) return true;
  }
  return false;
};

/** the shared declared junction points of two sampled entities */
const sharedPorts = (A: RawEntity, B: RawEntity): Array<[number, number]> => {
  const shared: Array<[number, number]> = [];
  for (const pa of A.ports) {
    for (const pb of B.ports) {
      if (samePointN(pa[0], pa[1], pb[0], pb[1])) shared.push([pa[0], pa[1]]);
    }
  }
  return shared;
};

/** gap between one pair of sampled entities (or null when no pair of points is allowed) */
function pairEntry(A: RawEntity, B: RawEntity, floor: number, exclusion: number): ClearanceEntry | null {
  const shared = sharedPorts(A, B);
  // Filter the allowed points once per entity pair instead of testing ports in the
  // inner loop. This keeps the arithmetic and the point order of the direct loop.
  const aPoints = shared.length > 0 ? A.points.filter((p) => !nearPort(p, shared, exclusion)) : A.points;
  const bPoints = shared.length > 0 ? B.points.filter((p) => !nearPort(p, shared, exclusion)) : B.points;
  if (!aPoints.length || !bPoints.length) return null;

  const radiusA = A.radius;
  const radiusB = B.radius;
  const berryAOwnsB = A.kind === "berry" && A.owner === B.id;
  const berryBOwnsA = B.kind === "berry" && B.owner === A.id;
  const skipA = radiusA + floor + 4;
  const skipB = radiusB + floor + 4;
  const skipA2 = skipA * skipA;
  const skipB2 = skipB * skipB;

  let best = Infinity;
  let at: [number, number] = [0, 0];
  for (const pa of aPoints) {
    const ax = pa[0];
    const ay = pa[1];
    for (const pb of bPoints) {
      const dx = ax - pb[0];
      const dy = ay - pb[1];
      const d2 = dx * dx + dy * dy;
      // a berry's seat is the end of its own curl: ignore that stretch of its owner
      if (berryAOwnsB && d2 <= skipA2) continue;
      if (berryBOwnsA && d2 <= skipB2) continue;
      if (d2 < best) {
        best = d2;
        at = [(ax + pb[0]) / 2, (ay + pb[1]) / 2];
      }
    }
  }
  if (!Number.isFinite(best)) return null;
  const gap = Math.sqrt(best) - radiusA - radiusB;
  return { a: A.id, b: B.id, gap, at };
}

/**
 * Full clearance report for a list of entities. The floor, spacing and junction
 * exclusion are explicit; defaults match the vine desk (floor 8, spacing 2.5,
 * exclusion 14).
 */
export function clearanceReport(
  entities: Array<Entity | Shape>,
  floor = 8,
  spacing = 2.5,
  exclusion = 14,
): ClearanceReport {
  const raw = entities.map((entity, index) =>
    sampleEntity(isEntity(entity) ? entity : toEntity(entity, `shape-${index + 1}`), spacing),
  );
  const pairs: ClearanceEntry[] = [];
  for (let i = 0; i < raw.length; i++) {
    for (let j = i + 1; j < raw.length; j++) {
      const entry = pairEntry(raw[i], raw[j], floor, exclusion);
      if (entry) pairs.push(entry);
    }
  }
  pairs.sort((p, q) => p.gap - q.gap);
  const minGap = pairs.length ? pairs[0].gap : Infinity;
  return { minGap, pairs, collisions: pairs.filter((p) => p.gap < floor), floor, entities: raw.length };
}

/**
 * Clearance of one entity against a list of other entities. The subject is
 * sampled once, so checking many candidate placements (for example a leaf
 * against the rest of a drawing) stays cheap.
 */
export function clearanceAgainst(
  subject: Shape | Entity,
  others: Array<Shape | Entity>,
  options: ClearanceOptions = {},
): { clear: boolean; entries: ClearanceEntry[] } {
  const floor = options.floor ?? 8;
  const spacing = options.spacing ?? 2.5;
  const exclusion = options.exclusion ?? 14;
  const raw = sampleEntity(toEntity(subject, "subject"), spacing);
  const rawOthers = others.map((other, index) => sampleEntity(toEntity(other, `other-${index}`), spacing));
  const entries: ClearanceEntry[] = [];
  for (const other of rawOthers) {
    const entry = pairEntry(raw, other, floor, exclusion);
    if (entry) entries.push(entry);
  }
  return { clear: entries.every((entry) => entry.gap >= floor), entries };
}

/** gap between two entities or shapes, with the same clearance rules as the report */
export function clearanceBetween(
  a: Shape | Entity,
  b: Shape | Entity,
  options: ClearanceOptions = {},
): ClearanceEntry | null {
  const floor = options.floor ?? 8;
  const spacing = options.spacing ?? 2.5;
  const exclusion = options.exclusion ?? 14;
  return pairEntry(
    sampleEntity(toEntity(a, "a"), spacing),
    sampleEntity(toEntity(b, "b"), spacing),
    floor,
    exclusion,
  );
}

/* ------------------------------------------------------------------ */
/* Exact circle-arc / disk incidence (doubles for angle tests only)    */
/* ------------------------------------------------------------------ */

const TAU = Math.PI * 2;
const ANGLE_EPS = 1e-7;
const LEN_EPS = 1e-6;

interface ArcNumeric {
  cx: number;
  cy: number;
  r: number;
  a0: number;
  a1: number;
  ccw: 0 | 1;
}

const arcNumeric = (arc: ArcShape): ArcNumeric => {
  const [sx, sy] = [num(arc.start.x), num(arc.start.y)];
  const [ex, ey] = [num(arc.end.x), num(arc.end.y)];
  const [cx, cy] = [num(arc.center.x), num(arc.center.y)];
  let a0 = Math.atan2(sy - cy, sx - cx);
  let a1 = Math.atan2(ey - cy, ex - cx);
  if (arc.ccw) {
    while (a1 <= a0) a1 += TAU;
  } else {
    while (a1 >= a0) a1 -= TAU;
  }
  return { cx, cy, r: num(arc.radius), a0, a1, ccw: arc.ccw };
};

const pointOnArc = (px: number, py: number, arc: ArcNumeric, tol = LEN_EPS): boolean => {
  const dx = px - arc.cx;
  const dy = py - arc.cy;
  if (Math.abs(Math.hypot(dx, dy) - arc.r) > tol) return false;
  if (arc.r === 0) return true;
  const angle = Math.atan2(dy, dx);
  if (arc.ccw) {
    const sweep = arc.a1 - arc.a0;
    const delta = (((angle - arc.a0) % TAU) + TAU) % TAU;
    return delta <= sweep + ANGLE_EPS || delta >= TAU - ANGLE_EPS;
  }
  const sweep = arc.a0 - arc.a1;
  const delta = (((arc.a0 - angle) % TAU) + TAU) % TAU;
  return delta <= sweep + ANGLE_EPS || delta >= TAU - ANGLE_EPS;
};

const minDistanceToArc = (px: number, py: number, arc: ArcNumeric): number => {
  const dx = px - arc.cx;
  const dy = py - arc.cy;
  const d = Math.hypot(dx, dy);
  if (d > 1e-12) {
    const angle = Math.atan2(dy, dx);
    const sweep = arc.ccw ? arc.a1 - arc.a0 : arc.a0 - arc.a1;
    const delta = arc.ccw ? (((angle - arc.a0) % TAU) + TAU) % TAU : (((arc.a0 - angle) % TAU) + TAU) % TAU;
    if (delta <= sweep + ANGLE_EPS) return Math.abs(d - arc.r);
  }
  const s = arcPointN(arc, arc.ccw ? arc.a0 : arc.a0);
  const e = arcPointN(arc, arc.a1);
  return Math.min(Math.hypot(px - s[0], py - s[1]), Math.hypot(px - e[0], py - e[1]));
};

const arcPointN = (arc: ArcNumeric, angle: number): [number, number] => [
  arc.cx + arc.r * Math.cos(angle),
  arc.cy + arc.r * Math.sin(angle),
];

const circleCirclePoints = (
  c1x: number,
  c1y: number,
  r1: number,
  c2x: number,
  c2y: number,
  r2: number,
): Array<[number, number]> => {
  const dx = c2x - c1x;
  const dy = c2y - c1y;
  const d = Math.hypot(dx, dy);
  if (d < 1e-9) return [];
  if (d > r1 + r2 + LEN_EPS || d < Math.abs(r1 - r2) - LEN_EPS) return [];
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h2 = r1 * r1 - a * a;
  const h = h2 > 0 ? Math.sqrt(h2) : 0;
  const mx = c1x + (a * dx) / d;
  const my = c1y + (a * dy) / d;
  const rx = (-dy / d) * h;
  const ry = (dx / d) * h;
  return h < 1e-9
    ? [[mx, my]]
    : [
        [mx + rx, my + ry],
        [mx - rx, my - ry],
      ];
};

const arcIntersectsArc = (a: ArcShape, b: ArcShape): boolean => {
  const A = arcNumeric(a);
  const B = arcNumeric(b);
  // endpoints lying on the other arc (covers shared ends and overlapping circles)
  for (const [px, py] of [arcPointN(A, A.a0), arcPointN(A, A.a1)]) {
    if (pointOnArc(px, py, B)) return true;
  }
  for (const [px, py] of [arcPointN(B, B.a0), arcPointN(B, B.a1)]) {
    if (pointOnArc(px, py, A)) return true;
  }
  for (const [px, py] of circleCirclePoints(A.cx, A.cy, A.r, B.cx, B.cy, B.r)) {
    if (pointOnArc(px, py, A) && pointOnArc(px, py, B)) return true;
  }
  return false;
};

const arcIntersectsDisk = (arc: ArcShape, disk: DiskShape): boolean => {
  const A = arcNumeric(arc);
  const cx = num(disk.center.x);
  const cy = num(disk.center.y);
  const radius = num(disk.radius);
  const dist = minDistanceToArc(cx, cy, A);
  return dist <= radius + LEN_EPS;
};

const shapeIntersects = (a: Shape, b: Shape): boolean => {
  if (a.kind === "disk" && b.kind === "disk") {
    const dx = num(a.center.x) - num(b.center.x);
    const dy = num(a.center.y) - num(b.center.y);
    return Math.hypot(dx, dy) <= num(a.radius) + num(b.radius) + LEN_EPS;
  }
  if (a.kind === "arc" && b.kind === "disk") return arcIntersectsDisk(a, b);
  if (a.kind === "disk" && b.kind === "arc") return arcIntersectsDisk(b, a);
  return arcIntersectsArc(a as ArcShape, b as ArcShape);
};

const shapesOf = (value: Shape | Entity): Shape[] => (isEntity(value) ? value.shapes : [value]);

/** true when two shapes or entities meet or cross (exact circle geometry, sampled for nothing) */
export function intersects(a: Shape | Entity, b: Shape | Entity): boolean {
  for (const sa of shapesOf(a)) {
    for (const sb of shapesOf(b)) {
      if (shapeIntersects(sa, sb)) return true;
    }
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* Sampled field coverage                                             */
/* ------------------------------------------------------------------ */

const distanceToShape = (px: number, py: number, shape: Shape): number => {
  if (shape.kind === "disk") {
    const d = Math.hypot(px - num(shape.center.x), py - num(shape.center.y)) - num(shape.radius);
    return Math.max(0, d);
  }
  return minDistanceToArc(px, py, arcNumeric(shape));
};

const normalizeGrid = (grid: number | GridSpec): GridSpec => {
  if (typeof grid === "number") {
    if (!Number.isInteger(grid) || grid < 1) throw new Error("fieldCoverage grid must be a positive integer");
    return { cols: grid, rows: grid };
  }
  if (!Number.isInteger(grid.cols) || !Number.isInteger(grid.rows) || grid.cols < 1 || grid.rows < 1) {
    throw new Error("fieldCoverage grid needs positive whole cols and rows");
  }
  return { cols: grid.cols, rows: grid.rows };
};

/**
 * Sample a rectangular frame on a regular grid and measure how much of it is
 * within `coverRadius` of any ink shape (arc or disk). The readout is explicitly
 * sampled and states whether it is pre-warp geometry. "Fully covered" means
 * coveredFraction >= 1 - tolerance for this grid and radius.
 */
export function fieldCoverage(
  shapes: Array<Shape | Entity>,
  frame: Frame,
  grid: number | GridSpec,
  options: CoverageOptions = {},
): CoverageReport {
  const size = normalizeGrid(grid);
  const coverRadius = options.coverRadius ?? 12;
  const tolerance = options.tolerance ?? 0;
  const preWarp = options.preWarp ?? true;
  if (!(frame.maxX > frame.minX) || !(frame.maxY > frame.minY)) {
    throw new Error("fieldCoverage needs a frame with maxX > minX and maxY > minY");
  }
  const flat: Shape[] = [];
  for (const item of shapes) for (const shape of shapesOf(item)) flat.push(shape);

  const sampleCount = size.cols * size.rows;
  const emptyCells: EmptyCell[] = [];
  const cellW = (frame.maxX - frame.minX) / size.cols;
  const cellH = (frame.maxY - frame.minY) / size.rows;
  for (let row = 0; row < size.rows; row++) {
    const y = frame.minY + (row + 0.5) * cellH;
    for (let col = 0; col < size.cols; col++) {
      const x = frame.minX + (col + 0.5) * cellW;
      let covered = false;
      for (const shape of flat) {
        if (distanceToShape(x, y, shape) <= coverRadius) {
          covered = true;
          break;
        }
      }
      if (!covered) emptyCells.push({ col, row, x, y });
    }
  }

  const coveredFraction = sampleCount ? (sampleCount - emptyCells.length) / sampleCount : 0;
  const emptySet = new Set(emptyCells.map((cell) => `${cell.col},${cell.row}`));
  const seen = new Set<string>();
  let largest: EmptyPocket | null = null;
  for (const start of emptyCells) {
    const startKey = `${start.col},${start.row}`;
    if (seen.has(startKey)) continue;
    const stack: EmptyCell[] = [start];
    const cells: EmptyCell[] = [];
    seen.add(startKey);
    while (stack.length) {
      const cell = stack.pop()!;
      cells.push(cell);
      for (const [dc, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as Array<[number, number]>) {
        const nc = cell.col + dc;
        const nr = cell.row + dr;
        const key = `${nc},${nr}`;
        if (!emptySet.has(key) || seen.has(key)) continue;
        seen.add(key);
        const next = emptyCells.find((c) => c.col === nc && c.row === nr)!;
        stack.push(next);
      }
    }
    if (!largest || cells.length > largest.size) {
      const center: [number, number] = [
        cells.reduce((sum, c) => sum + c.x, 0) / cells.length,
        cells.reduce((sum, c) => sum + c.y, 0) / cells.length,
      ];
      largest = { size: cells.length, cells, center };
    }
  }

  const label =
    options.label ??
    `sampled ${size.cols}×${size.rows} grid · cover radius ${coverRadius} · ${preWarp ? "pre-warp" : "post-warp"}`;
  return {
    coveredFraction,
    emptyCells,
    largestEmptyPocket: largest,
    sampleCount,
    grid: size,
    preWarp,
    label,
    coverRadius,
    tolerance,
    fullyCovered: coveredFraction >= 1 - tolerance,
  };
}
