/**
 * app/src/lib/variety-arcs.ts — circular-arc vine following the fitted cubic
 * Bézier guide.
 *
 * The fitted cubic chain is the invisible guide; the visible vine is a chain of
 * circle arcs sampled through points on that guide (three points determine each
 * arc). Branches follow their exact rational cubic ribbons the same way. The
 * guide is never drawn; the drawing is arcs of circles only, monoline black.
 */

import { cubicAt, type Point, type Span } from "./bezier.ts";
import type { VarietyCurve } from "./variety-curves.ts";

export interface CircleArc {
  start: Point;
  end: Point;
  /** circle centre and radius in model units (the same circle in a y-flipped plot) */
  center: Point;
  radius: number;
  /** SVG arc flags (computed in the y-down output frame) */
  large: 0 | 1;
  sweep: 0 | 1;
}

export interface ArcVine {
  main: CircleArc[];
  branches: CircleArc[][];
  /** largest sampled distance from the guide to its arc circle, in model units */
  deviation: number;
  /** deviation as a percentage of the guide bounding-box diagonal */
  deviationPercent: number;
  /** total circle arcs (main chain + branches) */
  arcCount: number;
}

const circumcircle = (a: Point, b: Point, c: Point): { center: Point; radius: number } | null => {
  const ax = a[0];
  const ay = a[1];
  const bx = b[0];
  const by = b[1];
  const cx = c[0];
  const cy = c[1];
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(d) < 1e-9) return null;
  const a2 = ax * ax + ay * ay;
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
  const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
  return { center: [ux, uy], radius: Math.hypot(ax - ux, ay - uy) };
};

/** SVG flags from the model points reflected into y-down output coordinates */
const arcFlags = (center: Point, p0: Point, pm: Point, p1: Point): { large: 0 | 1; sweep: 0 | 1 } => {
  const [cx, cy] = center;
  // reflect y only; uniform scale/translation does not change angles
  const angle = (p: Point): number => Math.atan2(-(p[1] - cy), p[0] - cx);
  const a0 = angle(p0);
  const a1 = angle(p1);
  const am = angle(pm);
  const tau = Math.PI * 2;
  const norm = (value: number): number => ((value % tau) + tau) % tau;
  // try the increasing-angle (sweep 1) direction first; the middle sample must
  // lie on the chosen arc, otherwise take the decreasing-angle side (sweep 0).
  const deltaPos = norm(a1 - a0);
  if (norm(am - a0) <= deltaPos) {
    return { large: deltaPos > Math.PI ? 1 : 0, sweep: 1 };
  }
  const deltaNeg = norm(a0 - a1);
  return { large: deltaNeg > Math.PI ? 1 : 0, sweep: 0 };
};

/** an arc through three points of a guide interval; null when nearly straight */
const arcThrough = (p0: Point, pm: Point, p1: Point): CircleArc | null => {
  const circle = circumcircle(p0, pm, p1);
  if (!circle) return null;
  const flags = arcFlags(circle.center, p0, pm, p1);
  return { start: p0, end: p1, center: circle.center, radius: circle.radius, ...flags };
};

const guidePoint = (span: Span, t: number): Point => cubicAt(span, t);

const branchSpan = (p0: Point, c1: Point, c2: Point, p3: Point): Span => ({
  s0: 0,
  s1: 1,
  p0,
  c1,
  c2,
  p3,
  clamped: false,
});

const distanceToGuide = (span: Span, t0: number, t1: number, arc: CircleArc): number => {
  let worst = 0;
  for (const f of [0.125, 0.25, 0.375, 0.625, 0.75, 0.875]) {
    const p = guidePoint(span, t0 + (t1 - t0) * f);
    const d = Math.abs(Math.hypot(p[0] - arc.center[0], p[1] - arc.center[1]) - arc.radius);
    if (d > worst) worst = d;
  }
  return worst;
};

/** build the circular-arc vine following the invisible fitted guide */
export function buildArcVine(
  curve: VarietyCurve,
  options: { arcsPerSpan?: number; branchArcs?: number } = {},
): ArcVine {
  const arcsPerSpan = Math.max(1, Math.floor(options.arcsPerSpan ?? 2));
  const branchArcs = Math.max(1, Math.floor(options.branchArcs ?? 2));

  let deviation = 0;
  const main: CircleArc[] = [];
  for (const span of curve.fitted.spans) {
    for (let j = 0; j < arcsPerSpan; j++) {
      const t0 = j / arcsPerSpan;
      const t1 = (j + 1) / arcsPerSpan;
      const tm = (t0 + t1) / 2;
      const p0 = guidePoint(span, t0);
      const pm = guidePoint(span, tm);
      const p1 = guidePoint(span, t1);
      const arc = arcThrough(p0, pm, p1);
      if (!arc) continue;
      main.push(arc);
      deviation = Math.max(deviation, distanceToGuide(span, t0, t1, arc));
    }
  }

  const branches: CircleArc[][] = [];
  for (const branch of curve.branches) {
    const bspan = branchSpan(
      [Number(branch.p0.x.n) / Number(branch.p0.x.d), Number(branch.p0.z.n) / Number(branch.p0.z.d)],
      [Number(branch.c1.x.n) / Number(branch.c1.x.d), Number(branch.c1.z.n) / Number(branch.c1.z.d)],
      [Number(branch.c2.x.n) / Number(branch.c2.x.d), Number(branch.c2.z.n) / Number(branch.c2.z.d)],
      [Number(branch.p3.x.n) / Number(branch.p3.x.d), Number(branch.p3.z.n) / Number(branch.p3.z.d)],
    );
    const chain: CircleArc[] = [];
    for (let j = 0; j < branchArcs; j++) {
      const t0 = j / branchArcs;
      const t1 = (j + 1) / branchArcs;
      const tm = (t0 + t1) / 2;
      const arc = arcThrough(guidePoint(bspan, t0), guidePoint(bspan, tm), guidePoint(bspan, t1));
      if (arc) chain.push(arc);
    }
    branches.push(chain);
  }

  const arcCount = main.length + branches.reduce((sum, chain) => sum + chain.length, 0);
  return {
    main,
    branches,
    deviation,
    deviationPercent: (deviation / curve.fitted.scale) * 100,
    arcCount,
  };
}

export function arcVineReadout(arcs: ArcVine): string {
  return (
    `${arcs.arcCount} circle arcs following the invisible cubic guide · ` +
    `max guide–arc deviation ${arcs.deviationPercent.toFixed(2)}% of diagonal`
  );
}
