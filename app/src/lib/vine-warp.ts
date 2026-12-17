/**
 * app/src/lib/vine-warp.ts — the vine adapter over the generic Möbius module.
 *
 * The map itself, its presets and the circle/disk images live in `mobius.ts`.
 * This file adds the vine-specific anchor: subtract the image of the foot so the
 * vine starts at its original origin (0, 0), then map every stroke, leaf and
 * berry of a `VineDesign`.
 */

import { qsub, type Qa } from "./exact-rational.ts";
import {
  WARP_PRESETS,
  isWarpId,
  mobiusArc,
  mobiusDisk,
  mobiusPoint,
  poleScale,
  poleVec,
  presetScale,
  warpPreset,
  type MobiusVec,
  type WarpPole,
  type WarpPreset,
} from "./mobius.ts";
import type { Berry, CircleArc, Leaf, Stroke, Vec, VineDesign } from "./vine.ts";

export {
  WARP_PRESETS,
  isWarpId,
  poleScale,
  poleVec,
  presetScale,
  warpPreset,
  type WarpPole,
  type WarpPreset,
};

export function invertPoint(p: Vec, pole: Vec, scale: Qa = { n: 1n, d: 1n }): Vec {
  return mobiusPoint(p, pole, scale);
}

/** the image of a circular arc under w = s|p|² / (z − pole), exact in Gaussian rationals */
export function invertArc(arc: CircleArc, pole: Vec, scale: Qa = { n: 1n, d: 1n }): CircleArc {
  return mobiusArc(arc, pole, scale);
}

export function invertDesign(design: VineDesign, pole: Vec, scale: Qa = { n: 1n, d: 1n }): VineDesign {
  // anchor the vine's foot at its original origin: subtract the image of the first station
  const foot = design.strokes[0]?.stations[0] ?? { x: { n: 0n, d: 1n }, y: { n: 0n, d: 1n } };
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
    const image = mobiusDisk({ center: berry.center, radius: berry.radius }, pole, scale);
    return { ...berry, center: shift(image.center), radius: image.radius };
  });
  return {
    ...design,
    strokes,
    leaves,
    berries,
    nodes: design.nodes.map(mapPoint),
  };
}

export type { MobiusVec };
