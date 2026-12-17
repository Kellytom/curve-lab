/**
 * app/src/lib/variety-outlier-svg.ts — clean method curves with outlier sides.
 *
 * A study's main curve is drawn at 2 pt; two formula-varied outlier curves sit
 * on either side at 1 pt to give it a sense of width. Each variant builder
 * supplies the main, plus and minus paths for a variation amount `delta`.
 * The writer tries the largest variation whose outlier bands stay free of
 * intersections, shrinking the variation when a band crosses its main curve or
 * the opposite side. If no tried variation is clear, the smallest is kept and
 * its intersections are flagged with red dots and a data attribute.
 */

import { catmullRomD } from "./svg.ts";

export type CurvePoint = [number, number];

export interface OutlierPaths {
  main: CurvePoint[][];
  plus: CurvePoint[][];
  minus: CurvePoint[][];
}

export type OutlierVariants = (delta: number) => OutlierPaths;

export interface OutlierSvgOptions {
  title: string;
  subtitle: string;
  /** variation fractions tried from widest to narrowest */
  deltas?: number[];
}

export interface OutlierResult {
  svg: string;
  delta: number;
  deltaPercent: number;
  intersections: number;
  flagged: boolean;
  intersectionPoints: CurvePoint[];
}

const W = 648;
const H = 432;
const INK = "#111111";
const MUTED = "#555555";
const FLAG = "#b3261e";
const DEFAULT_DELTAS = [0.05, 0.035, 0.025, 0.018, 0.012, 0.008, 0.005, 0.003];

const fmt = (value: number, places = 2): string => {
  const s = value.toFixed(places);
  return s.replace(/\.?0+$/, "") || "0";
};

const samePoint = (a: CurvePoint, b: CurvePoint, eps = 1e-6): boolean =>
  Math.hypot(a[0] - b[0], a[1] - b[1]) <= eps;

const prepPath = (raw: CurvePoint[], maxPoints = 90): CurvePoint[] => {
  const clean: CurvePoint[] = [];
  for (const point of raw) {
    if (!Number.isFinite(point[0]) || !Number.isFinite(point[1])) continue;
    const last = clean[clean.length - 1];
    if (last && samePoint(last, point, 1e-9)) continue;
    clean.push(point);
  }
  if (clean.length <= maxPoints) return clean;
  const out: CurvePoint[] = [];
  for (let i = 0; i < maxPoints; i++) {
    out.push(clean[Math.round((i * (clean.length - 1)) / (maxPoints - 1))]);
  }
  return out;
};

const cross = (ax: number, ay: number, bx: number, by: number): number => ax * by - ay * bx;

/** one intersection point of two segments, or null */
export function segmentIntersection(
  a: CurvePoint,
  b: CurvePoint,
  c: CurvePoint,
  d: CurvePoint,
): CurvePoint | null {
  const rx = b[0] - a[0];
  const ry = b[1] - a[1];
  const sx = d[0] - c[0];
  const sy = d[1] - c[1];
  const rxs = cross(rx, ry, sx, sy);
  const qpx = c[0] - a[0];
  const qpy = c[1] - a[1];
  if (Math.abs(rxs) < 1e-12) {
    if (Math.abs(cross(qpx, qpy, rx, ry)) > 1e-9) return null;
    const rr = rx * rx + ry * ry;
    if (rr < 1e-18) return null;
    const t0 = (qpx * rx + qpy * ry) / rr;
    const t1 = ((d[0] - a[0]) * rx + (d[1] - a[1]) * ry) / rr;
    const lo = Math.max(0, Math.min(t0, t1));
    const hi = Math.min(1, Math.max(t0, t1));
    if (hi >= lo - 1e-9) {
      const t = (lo + hi) / 2;
      return [a[0] + t * rx, a[1] + t * ry];
    }
    return null;
  }
  const t = cross(qpx, qpy, sx, sy) / rxs;
  const u = cross(qpx, qpy, rx, ry) / rxs;
  const eps = 1e-9;
  if (t >= -eps && t <= 1 + eps && u >= -eps && u <= 1 + eps) {
    return [a[0] + t * rx, a[1] + t * ry];
  }
  return null;
}

function addUniquePoint(points: CurvePoint[], point: CurvePoint): void {
  if (!points.some((existing) => samePoint(existing, point, 1e-4))) points.push(point);
}

/** intersections between two polyline curves (endpoints included) */
export function pathIntersections(a: CurvePoint[], b: CurvePoint[]): CurvePoint[] {
  const pa = prepPath(a);
  const pb = prepPath(b);
  const points: CurvePoint[] = [];
  for (let i = 1; i < pa.length; i++) {
    for (let j = 1; j < pb.length; j++) {
      const hit = segmentIntersection(pa[i - 1], pa[i], pb[j - 1], pb[j]);
      if (hit) addUniquePoint(points, hit);
    }
  }
  return points;
}

/** count band intersections: main vs plus, main vs minus, plus vs minus per path */
export function countBandIntersections(paths: OutlierPaths): {
  count: number;
  points: CurvePoint[];
} {
  const points: CurvePoint[] = [];
  const count = (a: CurvePoint[] | undefined, b: CurvePoint[] | undefined): void => {
    if (!a || !b) return;
    for (const point of pathIntersections(a, b)) addUniquePoint(points, point);
  };
  paths.main.forEach((mainPath, index) => {
    count(mainPath, paths.plus[index]);
    count(mainPath, paths.minus[index]);
    count(paths.plus[index], paths.minus[index]);
  });
  return { count: points.length, points };
}

interface RenderPaths {
  main: CurvePoint[][];
  plus: CurvePoint[][];
  minus: CurvePoint[][];
  note: string;
}

function renderCurveSvg(
  paths: RenderPaths,
  options: {
    title: string;
    subtitle: string;
    attrs?: string;
    intersections?: CurvePoint[];
    flagged?: boolean;
  },
): string {
  const all: CurvePoint[] = [];
  for (const path of paths.main) all.push(...path);
  for (const path of paths.plus) all.push(...path);
  for (const path of paths.minus) all.push(...path);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of all) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    maxX = 1;
    minY = 0;
    maxY = 1;
  }
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const margin = { left: 54, right: 26, top: 58, bottom: 36 };
  const plotW = W - margin.left - margin.right;
  const plotH = H - margin.top - margin.bottom;
  const scale = Math.min(plotW / spanX, plotH / spanY);
  const offsetX = margin.left + (plotW - spanX * scale) / 2;
  const offsetY = margin.top + (plotH - spanY * scale) / 2;
  const map = (p: CurvePoint): CurvePoint => [
    offsetX + (p[0] - minX) * scale,
    offsetY + (maxY - p[1]) * scale,
  ];
  const sideMarkup = [...paths.plus, ...paths.minus]
    .filter((path) => path.length >= 2)
    .map(
      (path) =>
        `<path d="${catmullRomD(path.map(map), 2)}" fill="none" stroke="${INK}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" data-role="outlier-curve"/>`,
    )
    .join("\n    ");
  const mainMarkup = paths.main
    .filter((path) => path.length >= 2)
    .map(
      (path) =>
        `<path d="${catmullRomD(path.map(map), 2)}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-role="main-curve"/>`,
    )
    .join("\n    ");
  const flags = (options.intersections ?? [])
    .map((point) => {
      const [x, y] = map(point);
      return `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="3" fill="${FLAG}" stroke="#ffffff" stroke-width="1" data-role="intersection"/>`;
    })
    .join("\n    ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${options.title}"${options.attrs ? ` ${options.attrs}` : ""}>
  <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
  <text x="${margin.left}" y="27" font-family="Georgia, serif" font-size="15" font-weight="600" fill="${INK}">${options.title}</text>
  <text x="${margin.left}" y="44" font-family="ui-monospace, Menlo, monospace" font-size="10" fill="${MUTED}">${options.subtitle}</text>
  <g data-role="outlier-sides">
    ${sideMarkup}
  </g>
  <g data-role="main-curves">
    ${mainMarkup}
  </g>
  ${flags ? `<g data-role="intersections">\n    ${flags}\n  </g>` : ""}
  <text x="${margin.left}" y="${H - 12}" font-family="ui-monospace, Menlo, monospace" font-size="10" fill="${MUTED}">${paths.note}</text>
</svg>`;
}

/** build a study drawing: main curve 2 pt, outlier sides 1 pt, intersections avoided or flagged */
export function buildOutlierStudySvg(variants: OutlierVariants, options: OutlierSvgOptions): OutlierResult {
  const deltas = options.deltas ?? DEFAULT_DELTAS;
  let best: {
    delta: number;
    paths: OutlierPaths;
    intersections: CurvePoint[];
  } | null = null;
  for (const delta of deltas) {
    const paths = variants(delta);
    if (!paths.main.length) continue;
    const found = countBandIntersections(paths);
    if (!best || found.count < best.intersections.length) {
      best = { delta, paths, intersections: found.points };
    }
    if (found.count === 0) break;
  }
  if (!best) {
    const fallback = variants(0);
    best = { delta: 0, paths: fallback, intersections: [] };
  }
  const flagged = best.intersections.length > 0;
  const deltaPercent = best.delta * 100;
  const intersectionText = flagged
    ? `flagged ${best.intersections.length} intersection${best.intersections.length === 1 ? "" : "s"}`
    : "no side/main intersections";
  const note = `main curve 2 pt · outlier sides 1 pt (±${fmt(deltaPercent, 2)}% variation) · ${intersectionText}`;
  const svg = renderCurveSvg(
    { ...best.paths, note },
    {
      title: options.title,
      subtitle: options.subtitle,
      attrs: `data-role="outlier-figure" data-delta="${fmt(best.delta, 5)}" data-intersections="${best.intersections.length}" data-flagged="${flagged}"`,
      intersections: best.intersections,
      flagged,
    },
  );
  return {
    svg,
    delta: best.delta,
    deltaPercent,
    intersections: best.intersections.length,
    flagged,
    intersectionPoints: best.intersections,
  };
}

/** plain main-curve drawing (no outlier sides): a clean base-curve reference */
export function buildMainCurveSvg(paths: CurvePoint[][], title: string, subtitle: string): string {
  return renderCurveSvg(
    { main: paths, plus: [], minus: [], note: "main base curve 2 pt" },
    { title, subtitle },
  );
}
