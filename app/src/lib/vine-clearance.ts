/**
 * app/src/lib/vine-clearance.ts — the vine adapter over the generic collision module.
 *
 * Projects a `VineDesign` onto generic arcs, disks and declared junction ports,
 * then asks `collision.ts` for the sampled clearance report. The measure is still
 * sampled (display and measurement only) and reports the smallest gap between
 * any two parts that are not joined at a declared junction.
 */

import { num } from "./exact-rational.ts";
import {
  clearanceReport as genericClearanceReport,
  type ClearanceEntry,
  type ClearanceReport,
  type Entity,
  type Shape,
} from "./collision.ts";
import type { CircleArc, Vec, VineDesign } from "./vine.ts";

export type { ClearanceEntry, ClearanceReport } from "./collision.ts";

const arcShape = (arc: CircleArc): Shape => ({
  kind: "arc",
  start: arc.start,
  end: arc.end,
  center: arc.center,
  radius: arc.radius,
  ccw: arc.ccw,
});

const samePoint = (a: Vec, b: Vec): boolean =>
  Math.abs(num(a.x) - num(b.x)) < 1e-6 && Math.abs(num(a.y) - num(b.y)) < 1e-6;

const addPort = (ports: Vec[], p: Vec): void => {
  if (!ports.some((q) => samePoint(q, p))) ports.push(p);
};

/** project a vine design to the generic entities used by the collision report */
export function designEntities(design: VineDesign): Entity[] {
  const entities: Entity[] = [];
  const strokeEntities = new Map<string, Entity>();

  for (const stroke of design.strokes) {
    const ports: Vec[] = [];
    for (const station of stroke.stations) addPort(ports, station);
    const entity: Entity = {
      id: stroke.id,
      kind: "stroke",
      shapes: stroke.arcs.map(arcShape),
      ports,
    };
    entities.push(entity);
    strokeEntities.set(stroke.id, entity);
  }

  design.leaves.forEach((leaf, index) => {
    const id = `leaf-${index + 1}`;
    const ports: Vec[] = [leaf.base];
    entities.push({
      id,
      kind: "leaf",
      shapes: leaf.arcs.map(arcShape),
      ports,
    });
    const owner = strokeEntities.get(leaf.on);
    if (owner) addPort(owner.ports!, leaf.base);
  });

  design.berries.forEach((berry, index) => {
    const id = `berry-${index + 1}`;
    const center = berry.center;
    entities.push({
      id,
      kind: "berry",
      shapes: [{ kind: "disk", center, radius: berry.radius }],
      ports: [center],
      owner: berry.on,
    });
    const owner = strokeEntities.get(berry.on);
    if (owner) addPort(owner.ports!, center);
  });

  return entities;
}

/** project every ink shape of a vine design (strokes, leaves, berries) */
export function designShapes(design: VineDesign): Shape[] {
  const shapes: Shape[] = [];
  for (const stroke of design.strokes) for (const arc of stroke.arcs) shapes.push(arcShape(arc));
  for (const leaf of design.leaves) for (const arc of leaf.arcs) shapes.push(arcShape(arc));
  for (const berry of design.berries) {
    shapes.push({ kind: "disk", center: berry.center, radius: berry.radius });
  }
  return shapes;
}

export function clearanceReport(
  design: VineDesign,
  floor = 8,
  spacing = 2.5,
  exclusion = 14,
): ClearanceReport {
  return genericClearanceReport(designEntities(design), floor, spacing, exclusion);
}
