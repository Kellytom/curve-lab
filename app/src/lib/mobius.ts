/**
 * app/src/lib/mobius.ts — generic exact Gaussian-rational Möbius maps of circles.
 *
 * One complex quotient does the whole map:
 *
 *     w = s·|p|² / (z − p)
 *
 * where the pole p is a Gaussian rational, s is a positive rational scale, and
 * the input coordinates are exact rational pairs. The shape is inversion in the
 * circle of radius √(s|p|²) centred at p; the real factor s|p|² only keeps the
 * model scale sensible. Every circle maps to a circle and every circular arc to
 * a circular arc, exactly in `Qa` fractions and `Gi` Gaussian rationals.
 *
 * This module has no vine imports. It owns the generic presets, points, arcs and
 * disks; `vine-warp.ts` is the apple adapter that anchors the foot and maps a
 * whole vine design.
 */

import { qadd, qsub, qmul, qdiv, qneg, rat, ONE, ZERO, type Qa } from "./exact-rational.ts";
import { GI_ONE, giConj, giDiv, giFromVec, giNorm2, giScale, giSub, giToVec } from "./gaussian.ts";

export interface MobiusVec {
  x: Qa;
  y: Qa;
}

export interface MobiusArc {
  start: MobiusVec;
  end: MobiusVec;
  center: MobiusVec;
  radius: Qa;
  /** in the +y-up model: 1 = counterclockwise, 0 = clockwise */
  ccw: 0 | 1;
}

export interface MobiusDisk {
  center: MobiusVec;
  radius: Qa;
}

/** the pole of each named warp, stored as whole-number Gaussian rational coordinates */
export interface WarpPole {
  x: [number, number];
  y: [number, number];
}

export interface WarpPreset {
  id: string;
  label: string;
  /** short pole text for the SVG header: "0 + 3000i" */
  short: string;
  pole: WarpPole;
  /** positive rational uniform scale for the warped model: [numerator, denominator] */
  scale: [number, number];
}

/**
 * Three growth poles chosen on the upward axis, ahead of the topmost tip. The
 * pole is above the shape, so the pull grows from foot to tip; each preset is
 * anchored at the foot and scaled so the clearance floor holds exactly.
 */
export const WARP_PRESETS: WarpPreset[] = [
  {
    id: "none",
    label: "no warp — the plain circle vine",
    short: "",
    pole: { x: [0, 1], y: [0, 1] },
    scale: [1, 1],
  },
  {
    id: "gentle",
    label: "gentle growth — pole 0 + 5000i",
    short: "0 + 5000i",
    pole: { x: [0, 1], y: [5000, 1] },
    scale: [5, 4],
  },
  {
    id: "steady",
    label: "steady growth — pole 0 + 3000i",
    short: "0 + 3000i",
    pole: { x: [0, 1], y: [3000, 1] },
    scale: [5, 4],
  },
  {
    id: "bold",
    label: "strong growth — pole 0 + 2000i",
    short: "0 + 2000i",
    pole: { x: [0, 1], y: [2000, 1] },
    scale: [5, 4],
  },
];

const presetById = new Map(WARP_PRESETS.map((p) => [p.id, p]));

export function warpPreset(id: string | undefined): WarpPreset | null {
  if (!id || id === "none") return null;
  return presetById.get(id) ?? null;
}

export function isWarpId(id: unknown): id is string {
  return typeof id === "string" && presetById.has(id);
}

export function poleVec(pole: WarpPole): MobiusVec {
  return { x: rat(pole.x[0], pole.x[1]), y: rat(pole.y[0], pole.y[1]) };
}

export function presetScale(preset: WarpPreset): Qa {
  return rat(preset.scale[0], preset.scale[1]);
}

const absQ = (a: Qa): Qa => (a.n < 0n ? qneg(a) : a);

/** the real, positive scale |p|² = px² + py² that keeps the image near model size */
export const poleScale = (pole: MobiusVec): Qa => {
  const k = qadd(qmul(pole.x, pole.x), qmul(pole.y, pole.y));
  if (k.n === 0n) throw new Error("the inversion pole cannot be the origin");
  return k;
};

/** the image of a point under w = s|p|²/(z − pole), exact in Gaussian rationals */
export function mobiusPoint(p: MobiusVec, pole: MobiusVec, scale: Qa = ONE): MobiusVec {
  const z = giFromVec(p);
  const zeta = giFromVec(pole);
  const diff = giSub(z, zeta);
  return giToVec(giScale(qmul(poleScale(pole), scale), giDiv(GI_ONE, diff)));
}

/** the image of a circular arc under w = s|p|²/(z − pole), exact in Gaussian rationals */
export function mobiusArc<T extends MobiusArc>(arc: T, pole: MobiusVec, scale: Qa = ONE): T {
  const zeta = giFromVec(pole);
  const c = giFromVec(arc.center);
  const dc = giSub(c, zeta);
  const r2 = qmul(arc.radius, arc.radius);
  const d = qsub(giNorm2(dc), r2);
  if (d.n === 0n) throw new Error("the inversion pole lies on this circle");
  const k = qmul(poleScale(pole), scale);
  const center = giToVec(giScale(qdiv(k, d), giConj(dc)));
  const radius = qdiv(qmul(k, arc.radius), absQ(d));
  const start = mobiusPoint(arc.start, pole, scale);
  const end = mobiusPoint(arc.end, pole, scale);
  const ccw = d.n < 0n ? ((arc.ccw ? 0 : 1) as 0 | 1) : arc.ccw;
  return { ...arc, start, end, center, radius, ccw };
}

/** the image circle of a disk's boundary under the same Möbius map */
export function mobiusDisk<T extends MobiusDisk>(
  disk: T,
  pole: MobiusVec,
  scale: Qa = ONE,
): T & { reversed: boolean } {
  const zeta = giFromVec(pole);
  const c = giFromVec(disk.center);
  const dc = giSub(c, zeta);
  const d = qsub(giNorm2(dc), qmul(disk.radius, disk.radius));
  if (d.n === 0n) throw new Error("the inversion pole lies on this circle");
  const k = qmul(poleScale(pole), scale);
  const center = giToVec(giScale(qdiv(k, d), giConj(dc)));
  const radius = qdiv(qmul(k, disk.radius), absQ(d));
  return { ...disk, center, radius, reversed: d.n < 0n };
}

export { ZERO, ONE, qadd, qsub, qmul, qdiv, qneg, rat };
