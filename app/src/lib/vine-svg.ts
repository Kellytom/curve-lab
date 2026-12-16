/**
 * app/src/lib/vine-svg.ts — write the vine as one black-and-white SVG in points.
 *
 * The drawable geometry stays in model coordinates (+y up). The entry choice
 * rotates the whole model by an exact quarter turn (for a left or right entry,
 * so the branches run up and down), then `toScreen` fits the oriented model to
 * the chosen rectangle in point units and flips +y once, at output. Every line
 * is `stroke-width="2"` in the SVG's own point coordinates, so the printed SVG
 * has literal 2 pt lines.
 */

import { num, qneg } from "./exact-rational.ts";
import { buildVine, vnum, type Berry, type CircleArc, type Leaf, type Vec, type VineDesign } from "./vine.ts";
import { warpPreset } from "./vine-warp.ts";

export type VineFormat = "tall" | "wide" | "square";
export type VineEntry = "bottom" | "left" | "right";

/** the three rectangles, in PostScript points (72 pt = 1 in) */
export const FORMAT_PT: Record<VineFormat, { width: number; height: number; inches: string }> = {
  tall: { width: 432, height: 648, inches: "6 × 9 in" },
  wide: { width: 648, height: 432, inches: "9 × 6 in" },
  square: { width: 540, height: 540, inches: "7.5 × 7.5 in" },
};

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export const arcPoint = (arc: CircleArc, t: number): [number, number] => {
  const [sx, sy] = vnum(arc.start);
  const [ex, ey] = vnum(arc.end);
  const [cx, cy] = vnum(arc.center);
  const r = num(arc.radius);
  const a0 = Math.atan2(sy - cy, sx - cx);
  let a1 = Math.atan2(ey - cy, ex - cx);
  if (arc.ccw) {
    while (a1 <= a0) a1 += Math.PI * 2;
  } else {
    while (a1 >= a0) a1 -= Math.PI * 2;
  }
  const angle = a0 + (a1 - a0) * t;
  return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
};

export function designBounds(design: VineDesign): Bounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const add = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  for (const stroke of design.strokes) {
    for (const arc of stroke.arcs) {
      for (let i = 0; i <= 24; i++) {
        const [x, y] = arcPoint(arc, i / 24);
        add(x, y);
      }
    }
  }
  for (const l of design.leaves) {
    for (const arc of l.arcs) {
      for (let i = 0; i <= 24; i++) {
        const [x, y] = arcPoint(arc, i / 24);
        add(x, y);
      }
    }
  }
  for (const b of design.berries) {
    const [x, y] = vnum(b.center);
    const r = num(b.radius);
    add(x - r, y - r);
    add(x + r, y + r);
  }
  return { minX, minY, maxX, maxY };
}

/** exact quarter-turn orientation: bottom leaves the model alone, left and right rotate it */
export function orientPoint(p: Vec, entry: VineEntry): Vec {
  if (entry === "bottom") return p;
  // left: clockwise quarter turn (x, y) -> (y, -x): the foot moves to the left, growth runs right
  if (entry === "left") return { x: p.y, y: qneg(p.x) };
  // right: counter-clockwise quarter turn (x, y) -> (-y, x): the foot moves to the right, growth runs left
  return { x: qneg(p.y), y: p.x };
}

const orientArc = (arc: CircleArc, entry: VineEntry): CircleArc => ({
  ...arc,
  start: orientPoint(arc.start, entry),
  end: orientPoint(arc.end, entry),
  center: orientPoint(arc.center, entry),
});

/** exact orientation of a whole design (rotation has determinant +1, so ccw is unchanged) */
export function orientDesign(design: VineDesign, entry: VineEntry): VineDesign {
  if (entry === "bottom") return design;
  const strokes = design.strokes.map((s) => ({
    ...s,
    arcs: s.arcs.map((a) => orientArc(a, entry)),
    stations: s.stations.map((p) => orientPoint(p, entry)),
  }));
  const leaves = design.leaves.map((l) => {
    const base = orientPoint(l.base, entry);
    const tip = orientPoint(l.tip, entry);
    return {
      ...l,
      base,
      tip,
      centerA: orientPoint(l.centerA, entry),
      centerB: orientPoint(l.centerB, entry),
      arcs: [orientArc(l.arcs[0], entry), orientArc(l.arcs[1], entry)] as [CircleArc, CircleArc],
    };
  });
  const berries = design.berries.map((b) => ({ ...b, center: orientPoint(b.center, entry) }));
  return { ...design, strokes, leaves, berries, nodes: design.nodes.map((p) => orientPoint(p, entry)) };
}

export interface VineSvgOptions {
  format?: VineFormat;
  entry?: VineEntry;
  /** draw the title, subtitle and legend inside the figure (default true) */
  annotated?: boolean;
  title?: string;
  subtitle?: string;
}

const fmt = (n: number, places = 2): string => {
  const s = n.toFixed(places);
  return s.replace(/\.?0+$/, "") || "0";
};

interface ScreenMap {
  x: (p: Vec) => number;
  y: (p: Vec) => number;
  scale: number;
}

const sx = (map: ScreenMap, p: Vec): number => map.x(p);
const sy = (map: ScreenMap, p: Vec): number => map.y(p);

export function vineSvg(design: VineDesign = buildVine(), opts: VineSvgOptions = {}): string {
  const format: VineFormat = opts.format ?? "tall";
  const entry: VineEntry = opts.entry ?? "bottom";
  const annotated = opts.annotated ?? true;
  const W = FORMAT_PT[format].width;
  const H = FORMAT_PT[format].height;
  const oriented = orientDesign(design, entry);
  const b = designBounds(oriented);
  const modelW = b.maxX - b.minX;
  const modelH = b.maxY - b.minY;

  // page margins inside the artwork: room for the title at the head and the legend at the foot
  const padX = annotated ? 24 : 16;
  const padTop = annotated ? 46 : 16;
  const padBottom = annotated ? 40 : 16;
  const availW = W - padX * 2;
  const availH = H - padTop - padBottom;
  const scale = Math.min(availW / modelW, availH / modelH);
  const drawW = modelW * scale;
  const drawH = modelH * scale;
  const originX = padX + (availW - drawW) / 2;
  const originY = padTop + (availH - drawH) / 2;

  // this is the one y-flip: model +y up becomes page y down
  const map: ScreenMap = {
    x: (p) => originX + (num(p.x) - b.minX) * scale,
    y: (p) => originY + (b.maxY - num(p.y)) * scale,
    scale,
  };

  const leafOutline = (l: Leaf): string => {
    const x0 = sx(map, l.base);
    const y0 = sy(map, l.base);
    const x1 = sx(map, l.tip);
    const y1 = sy(map, l.tip);
    // a Möbius-warped leaf's two arcs can have different radii, so each arc uses its own
    const r0 = fmt(num(l.arcs[0].radius) * scale);
    const r1 = fmt(num(l.arcs[1].radius) * scale);
    const sweep0 = l.arcs[0].ccw ? 0 : 1;
    const sweepBack = l.arcs[1].ccw ? 1 : 0;
    return `M${fmt(x0)} ${fmt(y0)} A${r0} ${r0} 0 0 ${sweep0} ${fmt(x1)} ${fmt(y1)} A${r1} ${r1} 0 0 ${sweepBack} ${fmt(x0)} ${fmt(y0)} Z`;
  };

  const stemArcs = oriented.strokes.filter((s) => s.layer === "stem").flatMap((s) => s.arcs);
  const woodArcs = oriented.strokes.filter((s) => s.layer !== "stem").flatMap((s) => s.arcs);
  const leafD = oriented.leaves.map(leafOutline).join(" ");

  const pathFor = (arcs: CircleArc[]): string =>
    arcs
      .map((a) => {
        const x0 = sx(map, a.start);
        const y0 = sy(map, a.start);
        const x1 = sx(map, a.end);
        const y1 = sy(map, a.end);
        const r = num(a.radius) * scale;
        // the y-flip reverses orientation, so a model-ccw arc has SVG sweep flag 0
        return `M${fmt(x0)} ${fmt(y0)} A${fmt(r)} ${fmt(r)} 0 0 ${a.ccw ? 0 : 1} ${fmt(x1)} ${fmt(y1)}`;
      })
      .join(" ");

  const stationDots = oriented.options.stations
    ? oriented.strokes
        .flatMap((s) => s.stations)
        .map((p) => {
          const cx = originX + (num(p.x) - b.minX) * scale;
          const cy = originY + (b.maxY - num(p.y)) * scale;
          return `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="1.3" fill="#000"/>`;
        })
        .join("\n    ")
    : "";

  const berryCircles = oriented.berries
    .map((bc: Berry) => {
      const cx = originX + (num(bc.center.x) - b.minX) * scale;
      const cy = originY + (b.maxY - num(bc.center.y)) * scale;
      return `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(num(bc.radius) * scale)}" fill="none" stroke="#000" stroke-width="2"/>`;
    })
    .join("\n    ");

  const title = opts.title ?? "Fig. V1 · Harmony and Variety";
  const entryLabel =
    entry === "bottom" ? "from the bottom" : entry === "left" ? "from the left" : "from the right";
  const warp = warpPreset(oriented.options.warp);
  const warpNote = warp ? ` · Möbius p = ${warp.short}` : "";
  const subtitle =
    opts.subtitle ??
    `circle-only vine · 2 pt black lines · ${FORMAT_PT[format].inches} · ${entryLabel}${warpNote}`;
  const legendY = H - (annotated ? 16 : 0);
  const leafNote = oriented.leaves.length ? "leaf: two mirrored arcs · " : "";
  const dotNote = oriented.options.stations ? "dots: exact stations · " : "";
  const warpLegend = warp ? `Gaussian rational warp w = |p|²/(z − p) · ` : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}pt" height="${H}pt" role="img" aria-label="${title}">
  <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
  ${
    annotated
      ? `<text x="${padX}" y="21" font-family="Georgia, 'Times New Roman', serif" font-size="12" font-weight="600" fill="#000">${title}</text>
  <text x="${padX}" y="33" font-family="ui-monospace, Menlo, monospace" font-size="6.4" fill="#000">${subtitle}</text>`
      : ""
  }
  <g fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="${pathFor(stemArcs)}"/>
    <path d="${pathFor(woodArcs)}"/>
    ${leafD ? `<path d="${leafD}"/>` : ""}
    ${berryCircles}
  </g>${
    stationDots
      ? `
  <g>
    ${stationDots}
  </g>`
      : ""
  }${
    annotated
      ? `
  <text x="${padX}" y="${legendY}" font-family="ui-monospace, Menlo, monospace" font-size="6.4" fill="#000">2 pt line · circular arcs only · ${warpLegend}${dotNote}${leafNote}exact rational stations</text>`
      : ""
  }
</svg>`;
}
