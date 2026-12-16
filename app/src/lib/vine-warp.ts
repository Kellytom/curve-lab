/**
 * app/src/lib/vine-warp.ts — an exact Gaussian-rational Möbius growth warp of the vine.
 *
 * One complex quotient does the whole warp:
 *
 *     w = s·|p|² / (z − p) − w(foot)
 *
 * where the pole p is a Gaussian rational, s is a positive rational scale, and every
 * point z of the vine is an exact rational pair. The shape is the Möbius inversion
 * `1/(z − p)`; the real factor `s|p|²` only keeps the warped model a sensible size, and
 * subtracting `w(foot)` anchors the foot of the vine at its original origin `(0, 0)`.
 *
 * Every growth preset places the pole ahead of the growing tip on the origin-to-top axis
 * (p = 0 + Y·i, Y above the whole vine). Then:
 *   - the foot maps to (0, 0) exactly;
 *   - the growth direction is preserved (foot below, tip above);
 *   - the local stretch |dw/dz| = s|p|²/|z − p|² grows from foot to tip, so the lower
 *     vine stays compact and the upper growth opens outward — no side-heavy lopsided warp.
 *
 * Complex inversion is a Möbius transformation, so it sends every circle to a circle and
 * every circular arc to a circular arc; the image arc keeps exact rational endpoints,
 * centre and radius. With real coordinates alone the same circle image would be a separate
 * inversion-of-a-circle derivation for the centre, radius and arc-side choice; with
 * `giDiv` it is this formula.
 *
 * For a source circle with centre c, radius R, and pole p:
 *
 *     D       = |c − p|² − R²
 *     centre' = s|p|² · conj(c − p) / D        radius' = s|p|² · R / |D|
 *
 * If D < 0 the pole is inside the source circle, so the image traversal reverses.
 */

import { qneg, qadd, qsub, qmul, qdiv, rat, ONE, ZERO, type Qa } from "./exact-rational.ts";
import { GI_ONE, giConj, giDiv, giFromVec, giNorm2, giScale, giSub, giToVec } from "./gaussian.ts";
import type { Berry, CircleArc, Leaf, Stroke, Vec, VineDesign } from "./vine.ts";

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
 * Three growth poles chosen on the vine's upward axis, ahead of the topmost leaf.
 * The pole is above the vine, so the pull grows from the foot to the tip; each preset is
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

export function poleVec(pole: WarpPole): Vec {
  return { x: rat(pole.x[0], pole.x[1]), y: rat(pole.y[0], pole.y[1]) };
}

export function presetScale(preset: WarpPreset): Qa {
  return rat(preset.scale[0], preset.scale[1]);
}

const absQ = (a: Qa): Qa => (a.n < 0n ? qneg(a) : a);

/** the real, positive scale |p|² = px² + py² that keeps the warped vine near model size */
export const poleScale = (pole: Vec): Qa => {
  const k = qadd(qmul(pole.x, pole.x), qmul(pole.y, pole.y));
  if (k.n === 0n) throw new Error("the inversion pole cannot be the origin");
  return k;
};

export function invertPoint(p: Vec, pole: Vec, scale: Qa = ONE): Vec {
  const z = giFromVec(p);
  const zeta = giFromVec(pole);
  const diff = giSub(z, zeta);
  return giToVec(giScale(qmul(poleScale(pole), scale), giDiv(GI_ONE, diff)));
}

/** the image of a circular arc under w = s|p|² / (z − pole), exact in Gaussian rationals */
export function invertArc(arc: CircleArc, pole: Vec, scale: Qa = ONE): CircleArc {
  const zeta = giFromVec(pole);
  const c = giFromVec(arc.center);
  const dc = giSub(c, zeta);
  const r2 = qmul(arc.radius, arc.radius);
  const d = qsub(giNorm2(dc), r2);
  if (d.n === 0n) throw new Error("the inversion pole lies on this circle");
  const k = qmul(poleScale(pole), scale);
  const center = giToVec(giScale(qdiv(k, d), giConj(dc)));
  const radius = qdiv(qmul(k, arc.radius), absQ(d));
  const start = invertPoint(arc.start, pole, scale);
  const end = invertPoint(arc.end, pole, scale);
  const ccw = d.n < 0n ? ((arc.ccw ? 0 : 1) as 0 | 1) : arc.ccw;
  return { ...arc, start, end, center, radius, ccw };
}

export function invertDesign(design: VineDesign, pole: Vec, scale: Qa = ONE): VineDesign {
  const k = qmul(poleScale(pole), scale);
  // anchor the vine's foot at its original origin: subtract the image of the first station
  const foot = design.strokes[0]?.stations[0] ?? { x: ZERO, y: ZERO };
  const anchor = invertPoint(foot, pole, scale);
  const shift = (v: Vec): Vec => ({ x: qsub(v.x, anchor.x), y: qsub(v.y, anchor.y) });
  const mapPoint = (p: Vec): Vec => shift(invertPoint(p, pole, scale));
  const mapArc = (arc: CircleArc): CircleArc => {
    const image = invertArc(arc, pole, scale);
    return {
      ...image,
      start: shift(image.start),
      end: shift(image.end),
      center: shift(image.center),
    };
  };

  const strokes: Stroke[] = design.strokes.map((stroke) => ({
    ...stroke,
    arcs: stroke.arcs.map(mapArc),
    stations: stroke.stations.map(mapPoint),
  }));
  const leaves: Leaf[] = design.leaves.map((leaf) => {
    const arcs: [CircleArc, CircleArc] = [mapArc(leaf.arcs[0]), mapArc(leaf.arcs[1])];
    return {
      ...leaf,
      base: mapPoint(leaf.base),
      tip: mapPoint(leaf.tip),
      centerA: arcs[0].center,
      centerB: arcs[1].center,
      radius: arcs[0].radius,
      arcs,
    };
  });
  const berries: Berry[] = design.berries.map((berry) => {
    const c = giFromVec(berry.center);
    const dc = giSub(c, giFromVec(pole));
    const d = qsub(giNorm2(dc), qmul(berry.radius, berry.radius));
    if (d.n === 0n) throw new Error("the inversion pole lies on this berry circle");
    const center = shift(giToVec(giScale(qdiv(k, d), giConj(dc))));
    const radius = qdiv(qmul(k, berry.radius), absQ(d));
    return { ...berry, center, radius };
  });
  return {
    ...design,
    strokes,
    leaves,
    berries,
    nodes: design.nodes.map(mapPoint),
  };
}
