/**
 * app/src/lib/vine-clearance.ts — measure clear space between the vine's parts.
 *
 * The geometry is exact; the measure samples every circular arc into short chords
 * (display and measurement only) and reports the smallest gap between any two
 * parts that are not joined at a declared junction. A crossing shows as gap 0.
 */

import { num } from "./exact-rational.ts";
import { arcPoint } from "./vine-svg.ts";
import type { CircleArc, Vec, VineDesign } from "./vine.ts";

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

interface Entity {
  id: string;
  kind: "stroke" | "leaf" | "berry";
  points: Array<[number, number]>;
  ports: Vec[];
  /** for a berry: its radius and its owning stroke id */
  radius?: number;
  owner?: string;
}

const samePoint = (a: Vec, b: Vec): boolean =>
  Math.abs(num(a.x) - num(b.x)) < 1e-6 && Math.abs(num(a.y) - num(b.y)) < 1e-6;

const arcSamples = (arc: CircleArc, spacing = 2.5): Array<[number, number]> => {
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
  const length = Math.abs(a1 - a0) * num(arc.radius);
  const steps = Math.min(180, Math.max(8, Math.ceil(length / spacing)));
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) pts.push(arcPoint(arc, i / steps));
  return pts;
};

export function clearanceReport(
  design: VineDesign,
  floor = 8,
  spacing = 2.5,
  exclusion = 14,
): ClearanceReport {
  const entities: Entity[] = [];
  const ports = new Map<string, Vec[]>();
  const addPort = (id: string, p: Vec) => {
    const list = ports.get(id) ?? [];
    if (!list.some((q) => samePoint(q, p))) list.push(p);
    ports.set(id, list);
  };

  for (const stroke of design.strokes) {
    const points: Array<[number, number]> = [];
    for (const arc of stroke.arcs) points.push(...arcSamples(arc, spacing));
    entities.push({ id: stroke.id, kind: "stroke", points, ports: [] });
    for (const st of stroke.stations) addPort(stroke.id, st);
  }
  // two strokes share a port wherever their endpoints or stations coincide
  for (const s of design.strokes) {
    for (const st of s.stations) {
      for (const other of design.strokes) {
        if (other.id === s.id) continue;
        if (other.stations.some((q) => samePoint(q, st))) addPort(other.id, st);
      }
    }
  }

  design.leaves.forEach((leaf, i) => {
    const id = `leaf-${i + 1}`;
    const points: Array<[number, number]> = [];
    for (const arc of leaf.arcs) points.push(...arcSamples(arc, spacing));
    entities.push({ id, kind: "leaf", points, ports: [] });
    addPort(id, leaf.base);
    const on = design.strokes.find((s) => s.id === leaf.on);
    if (on) addPort(on.id, leaf.base);
  });

  design.berries.forEach((berry, i) => {
    const id = `berry-${i + 1}`;
    const center: [number, number] = [num(berry.center.x), num(berry.center.y)];
    entities.push({
      id,
      kind: "berry",
      points: [center],
      ports: [],
      radius: num(berry.radius),
      owner: berry.on,
    });
    addPort(id, berry.center);
    const on = design.strokes.find((s) => s.id === berry.on);
    if (on) addPort(on.id, berry.center);
  });

  for (const e of entities) e.ports = ports.get(e.id) ?? [];

  const nearPort = (p: [number, number], list: Vec[], r: number): boolean => {
    for (const q of list) {
      const dx = p[0] - num(q.x);
      const dy = p[1] - num(q.y);
      if (dx * dx + dy * dy <= r * r) return true;
    }
    return false;
  };

  const pairs: ClearanceEntry[] = [];
  for (let i = 0; i < entities.length; i++) {
    for (let j = i + 1; j < entities.length; j++) {
      const A = entities[i];
      const B = entities[j];
      const shared: Vec[] = [];
      for (const p of A.ports) for (const q of B.ports) if (samePoint(p, q)) shared.push(p);
      const radiusA = A.radius ?? 0;
      const radiusB = B.radius ?? 0;
      let best = Infinity;
      let at: [number, number] = [0, 0];
      for (const pa of A.points) {
        if (shared.length && nearPort(pa, shared, exclusion)) continue;
        for (const pb of B.points) {
          if (shared.length && nearPort(pb, shared, exclusion)) continue;
          // a berry's seat is the end of its own curl: ignore the last stretch of its owner
          if (A.kind === "berry" && A.owner === B.id) {
            const r = radiusA + floor;
            if ((pa[0] - pb[0]) ** 2 + (pa[1] - pb[1]) ** 2 <= (r + 4) ** 2) continue;
          }
          if (B.kind === "berry" && B.owner === A.id) {
            const r = radiusB + floor;
            if ((pa[0] - pb[0]) ** 2 + (pa[1] - pb[1]) ** 2 <= (r + 4) ** 2) continue;
          }
          const dx = pa[0] - pb[0];
          const dy = pa[1] - pb[1];
          const d2 = dx * dx + dy * dy;
          if (d2 < best) {
            best = d2;
            at = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2];
          }
        }
      }
      if (!Number.isFinite(best)) continue;
      const gap = Math.sqrt(best) - radiusA - radiusB;
      pairs.push({ a: A.id, b: B.id, gap, at });
    }
  }
  pairs.sort((p, q) => p.gap - q.gap);
  const minGap = pairs.length ? pairs[0].gap : Infinity;
  return { minGap, pairs, collisions: pairs.filter((p) => p.gap < floor), floor, entities: entities.length };
}
