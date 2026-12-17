/**
 * app/src/lib/variety-bezier-chain.ts — smooth cubic Bézier chain derived from
 * the exact rational arc weave.
 *
 * Algorithm (least-squares G1 cubic Hermite fit):
 * 1. Take the arc stations (shared start/end points) as fixed knots.
 * 2. At each internal knot, take the unit tangent direction as the normalised
 *    sum of the incoming arc's end tangent and the outgoing arc's start tangent;
 *    at the chain ends use the single arc tangent. Sharing one tangent direction
 *    per knot makes the cubic chain G1-smooth (no kinks at the joins).
 * 3. On each arc interval fit one cubic Bézier with fixed endpoint knots and
 *    fixed end tangent directions, solving a 2×2 linear least-squares system for
 *    the two handle lengths by matching samples along the circular arc.
 *
 * The result is a second, smooth cubic Bézier chain that follows the arcs; its
 * fitted controls are doubles and labelled approximate, while the arcs stay the
 * exact rational construction.
 */

import type { ArcVine, CircleArc } from "./variety-arcs.ts";

export type FitPoint = [number, number];

export interface SmoothCubicSpan {
  p0: FitPoint;
  c1: FitPoint;
  c2: FitPoint;
  p3: FitPoint;
  /** fitted outgoing and incoming handle lengths */
  alpha: number;
  beta: number;
  /** maximum sampled distance to the source circular arc */
  error: number;
}

export interface SmoothBezierChain {
  spans: SmoothCubicSpan[];
  stations: FitPoint[];
  maxError: number;
  errorPercent: number;
  label: string;
}

export interface SmoothArcVine {
  main: SmoothBezierChain;
  branches: SmoothBezierChain[];
  maxError: number;
  errorPercent: number;
}

const pointOnArc = (arc: CircleArc, t: number): FitPoint => {
  const cx = arc.center[0];
  const cy = arc.center[1];
  const a0 = Math.atan2(arc.start[1] - cy, arc.start[0] - cx);
  const sign = arc.sweep === 0 ? 1 : -1;
  const a = a0 + sign * ((arc.angleDegrees * Math.PI) / 180) * t;
  return [cx + arc.radius * Math.cos(a), cy + arc.radius * Math.sin(a)];
};

const tangentOnArc = (arc: CircleArc, t: number): FitPoint => {
  const cx = arc.center[0];
  const cy = arc.center[1];
  const a0 = Math.atan2(arc.start[1] - cy, arc.start[0] - cx);
  const sign = arc.sweep === 0 ? 1 : -1;
  const a = a0 + sign * ((arc.angleDegrees * Math.PI) / 180) * t;
  return [-sign * Math.sin(a), sign * Math.cos(a)];
};

const normalize = (v: FitPoint): FitPoint => {
  const length = Math.hypot(v[0], v[1]);
  return length > 1e-12 ? [v[0] / length, v[1] / length] : [1, 0];
};

const cubicPoint = (span: SmoothCubicSpan, t: number): FitPoint => {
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

const fitArcSegment = (
  arc: CircleArc,
  p0: FitPoint,
  p3: FitPoint,
  t0: FitPoint,
  t1: FitPoint,
): SmoothCubicSpan => {
  // least-squares handles: C1 = p0 + alpha·t0, C2 = p3 − beta·t1
  let a11 = 0;
  let a12 = 0;
  let a22 = 0;
  let rhs1 = 0;
  let rhs2 = 0;
  for (let k = 1; k <= 9; k++) {
    const t = k / 10;
    const q = pointOnArc(arc, t);
    const b0 = (1 - t) ** 3;
    const b1 = 3 * t * (1 - t) ** 2;
    const b2 = 3 * t * t * (1 - t);
    const b3 = t ** 3;
    const base: FitPoint = [(b0 + b1) * p0[0] + (b2 + b3) * p3[0], (b0 + b1) * p0[1] + (b2 + b3) * p3[1]];
    const u: FitPoint = [b1 * t0[0], b1 * t0[1]];
    const v: FitPoint = [-b2 * t1[0], -b2 * t1[1]];
    const r: FitPoint = [q[0] - base[0], q[1] - base[1]];
    a11 += u[0] * u[0] + u[1] * u[1];
    a12 += u[0] * v[0] + u[1] * v[1];
    a22 += v[0] * v[0] + v[1] * v[1];
    rhs1 += u[0] * r[0] + u[1] * r[1];
    rhs2 += v[0] * r[0] + v[1] * r[1];
  }
  const det = a11 * a22 - a12 * a12;
  let alpha = Math.abs(det) > 1e-12 ? (rhs1 * a22 - rhs2 * a12) / det : 1;
  let beta = Math.abs(det) > 1e-12 ? (a11 * rhs2 - a12 * rhs1) / det : 1;
  if (!Number.isFinite(alpha) || alpha < 0) {
    alpha = 0;
    beta = a22 > 0 ? rhs2 / a22 : 0;
  }
  if (!Number.isFinite(beta) || beta < 0) {
    beta = 0;
    alpha = a11 > 0 ? rhs1 / a11 : 0;
  }
  const span: SmoothCubicSpan = {
    p0,
    c1: [p0[0] + alpha * t0[0], p0[1] + alpha * t0[1]],
    c2: [p3[0] - beta * t1[0], p3[1] - beta * t1[1]],
    p3,
    alpha,
    beta,
    error: 0,
  };
  let error = 0;
  for (let k = 0; k <= 100; k++) {
    const t = k / 100;
    const q = pointOnArc(arc, t);
    const p = cubicPoint(span, t);
    error = Math.max(error, Math.hypot(p[0] - q[0], p[1] - q[1]));
  }
  span.error = error;
  return span;
};

const fitChain = (chain: CircleArc[], scale: number): SmoothBezierChain => {
  if (!chain.length) {
    return {
      spans: [],
      stations: [],
      maxError: 0,
      errorPercent: 0,
      label: "smooth cubic Bézier chain fitted to the arc stations and averaged tangents",
    };
  }
  const stations: FitPoint[] = [chain[0].start];
  for (const arc of chain) stations.push(arc.end);
  const tangents: FitPoint[] = stations.map((_, index) => {
    if (index === 0) return tangentOnArc(chain[0], 0);
    if (index === chain.length) return tangentOnArc(chain[chain.length - 1], 1);
    const before = tangentOnArc(chain[index - 1], 1);
    const after = tangentOnArc(chain[index], 0);
    return normalize([before[0] + after[0], before[1] + after[1]]);
  });
  const spans = chain.map((arc, index) =>
    fitArcSegment(arc, stations[index], stations[index + 1], tangents[index], tangents[index + 1]),
  );
  const maxError = spans.length ? Math.max(...spans.map((span) => span.error)) : 0;
  return {
    spans,
    stations,
    maxError,
    errorPercent: (maxError / scale) * 100,
    label: "smooth cubic Bézier chain fitted to the arc stations and averaged tangents",
  };
};

/** build the smooth cubic Bézier chain that takes its cues from the arc vine */
export function smoothBezierFromArcs(arcs: ArcVine, scale: number): SmoothArcVine {
  const main = fitChain(arcs.main, scale);
  const branches = arcs.branches.map((chain) => fitChain(chain, scale));
  const maxError = Math.max(main.maxError, ...branches.map((branch) => branch.maxError));
  return { main, branches, maxError, errorPercent: (maxError / scale) * 100 };
}

export function smoothBezierReadout(smooth: SmoothArcVine): string {
  const spans =
    smooth.main.spans.length + smooth.branches.reduce((sum, branch) => sum + branch.spans.length, 0);
  return `${spans} smooth cubic Bézier spans fitted to the arcs · max arc-fit error ${smooth.errorPercent.toFixed(2)}% of diagonal`;
}
