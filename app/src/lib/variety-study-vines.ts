/**
 * app/src/lib/variety-study-vines.ts — clean monoline vines that follow the
 * hidden base curve of each method study.
 *
 * A study's base curve is kept as an invisible guide (`stroke="none"`); the
 * visible vine is a chain of exact-rational circular arcs woven around that
 * guide, then fitted by a smooth G1 cubic Bézier chain, with small leaves. The
 * guide itself is the standard study drawing's geometry — no new formula is
 * invented here.
 */

import { q, num, type Qa } from "./exact-rational.ts";
import { leaf, type Leaf, type Vec } from "./vine.ts";
import { exactArcThrough, nearestRationalDirection, type ArcVine, type CircleArc } from "./variety-arcs.ts";
import { smoothBezierFromArcs } from "./variety-bezier-chain.ts";

export type GuidePoint = [number, number];

export interface StudyVineOptions {
  title: string;
  subtitle: string;
  /** fixed number of arcs per path; omitted = adaptive by arc length */
  arcs?: number;
  minAngleDegrees?: number;
  maxAngleDegrees?: number;
  /** attach small leaves at path ends (default true) */
  leaves?: boolean;
  /** attach side leaves on longer paths (default true for <= 3 paths) */
  sideLeaves?: boolean;
}

const W = 648;
const H = 432;
const INK = "#111111";
const MUTED = "#555555";
const QUANT = 10000;

const fmt = (value: number, places = 2): string => {
  const s = value.toFixed(places);
  return s.replace(/\.?0+$/, "") || "0";
};

const rational = (value: number): Qa => q(BigInt(Math.round(value * QUANT)), BigInt(QUANT));

const rationalPoint = (point: GuidePoint): Vec => ({
  x: rational(point[0]),
  y: rational(point[1]),
});

const cleanPath = (points: GuidePoint[]): GuidePoint[] => {
  const out: GuidePoint[] = [];
  for (const [x, y] of points) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const last = out[out.length - 1];
    if (last && Math.hypot(x - last[0], y - last[1]) < 1e-10) continue;
    out.push([x, y]);
  }
  return out;
};

const cumulativeLengths = (points: GuidePoint[]): { cumulative: number[]; total: number } => {
  const cumulative: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i][0] - points[i - 1][0];
    const dy = points[i][1] - points[i - 1][1];
    cumulative.push(cumulative[i - 1] + Math.hypot(dx, dy));
  }
  return { cumulative, total: cumulative[cumulative.length - 1] || 0 };
};

const pointAtLength = (points: GuidePoint[], cumulative: number[], target: number): GuidePoint => {
  if (target <= 0) return points[0];
  const total = cumulative[cumulative.length - 1];
  if (target >= total) return points[points.length - 1];
  let low = 0;
  let high = cumulative.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (cumulative[mid] <= target) low = mid;
    else high = mid;
  }
  const span = cumulative[high] - cumulative[low] || 1;
  const t = (target - cumulative[low]) / span;
  return [
    points[low][0] + (points[high][0] - points[low][0]) * t,
    points[low][1] + (points[high][1] - points[low][1]) * t,
  ];
};

const pointOnArc = (arc: CircleArc, t: number): GuidePoint => {
  const cx = arc.center[0];
  const cy = arc.center[1];
  const a0 = Math.atan2(arc.start[1] - cy, arc.start[0] - cx);
  const sign = arc.sweep === 0 ? 1 : -1;
  const angle = a0 + sign * ((arc.angleDegrees * Math.PI) / 180) * t;
  return [cx + arc.radius * Math.cos(angle), cy + arc.radius * Math.sin(angle)];
};

/** render a clean monoline vine following each supplied hidden guide path */
export function studyVineSvg(rawPaths: GuidePoint[][], options: StudyVineOptions): string {
  const paths = rawPaths.map(cleanPath).filter((points) => points.length >= 2);
  if (!paths.length) return "";

  const firstPass = paths.flat();
  let baseMinX = Infinity;
  let baseMaxX = -Infinity;
  let baseMinY = Infinity;
  let baseMaxY = -Infinity;
  for (const [x, y] of firstPass) {
    baseMinX = Math.min(baseMinX, x);
    baseMaxX = Math.max(baseMaxX, x);
    baseMinY = Math.min(baseMinY, y);
    baseMaxY = Math.max(baseMaxY, y);
  }
  const diagonal = Math.hypot(baseMaxX - baseMinX, baseMaxY - baseMinY) || 1;
  const minAngle = options.minAngleDegrees ?? 60;
  const maxAngle = options.maxAngleDegrees ?? 140;
  const chains: CircleArc[][] = [];
  const angles: number[] = [];
  const rawChains: GuidePoint[][] = [];
  let maxBow = 0;

  paths.forEach((points, pathIndex) => {
    const { cumulative, total } = cumulativeLengths(points);
    if (total < 1e-9) return;
    const n = options.arcs ?? Math.max(2, Math.min(30, Math.round((total / diagonal) * 12.5)));
    const rawStations: GuidePoint[] = [];
    for (let j = 0; j <= n; j++) {
      rawStations.push(pointAtLength(points, cumulative, (total * j) / n));
    }
    const chain: CircleArc[] = [];
    for (let j = 0; j < n; j++) {
      const p0 = rawStations[j];
      const p1 = rawStations[j + 1];
      const q0 = rationalPoint(p0);
      const q1 = rationalPoint(p1);
      if (q0.x.n === q1.x.n && q0.x.d === q1.x.d && q0.y.n === q1.y.n && q0.y.d === q1.y.d) {
        continue;
      }
      const midRaw = pointAtLength(points, cumulative, (total * (j + 0.5)) / n);
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const chord = Math.hypot(dx, dy);
      if (chord < 1e-9) continue;
      const phase = ((j + pathIndex) % 4) / 4;
      const targetAngle = minAngle + (maxAngle - minAngle) * phase;
      const bowRatio = 0.5 * Math.tan((targetAngle * Math.PI) / 180 / 4);
      const bow = chord * bowRatio;
      const side = (j + pathIndex) % 2 === 0 ? 1 : -1;
      const nx = -dy / chord;
      const ny = dx / chord;
      const bowed: GuidePoint = [midRaw[0] + nx * bow * side, midRaw[1] + ny * bow * side];
      const qm = rationalPoint(bowed);
      const arc = exactArcThrough(q0, qm, q1);
      if (!arc) continue;
      chain.push(arc);
      angles.push(arc.angleDegrees);
      const bowLength = Math.hypot(bowed[0] - midRaw[0], bowed[1] - midRaw[1]);
      if (bowLength > maxBow) maxBow = bowLength;
    }
    if (chain.length) {
      chains.push(chain);
      rawChains.push(rawStations);
    }
  });

  if (!chains.length) return "";

  const leaves: Leaf[] = [];
  if (options.leaves !== false) {
    const leafHalfLength = rational(diagonal * 0.018);
    const leafHalfWidth = rational(diagonal * 0.006);
    const safeA = leafHalfLength.n > 0n ? leafHalfLength : rational(0.001);
    const safeB = leafHalfWidth.n > 0n ? leafHalfWidth : rational(0.0005);
    const addLeaf = (base: Vec, tangentAngleDeg: number, offsetDeg: number, id: string): void => {
      const axis = nearestRationalDirection(tangentAngleDeg + offsetDeg);
      leaves.push(leaf(base, axis, safeA, safeB, id));
    };

    chains.forEach((chain, chainIndex) => {
      const raw = rawChains[chainIndex];
      const lastArc = chain[chain.length - 1];
      const endRaw = raw[raw.length - 1];
      const prevRaw = raw[raw.length - 2] ?? endRaw;
      const endAngle = (Math.atan2(endRaw[1] - prevRaw[1], endRaw[0] - prevRaw[0]) * 180) / Math.PI;
      addLeaf(lastArc.exact!.end, endAngle, 0, `study-end-${chainIndex}`);
      const withSide = options.sideLeaves ?? paths.length <= 3;
      if (withSide && chain.length >= 4) {
        const k1 = Math.floor(chain.length / 3);
        const k2 = Math.floor((2 * chain.length) / 3);
        for (const [index, offset] of [
          [k1, 60],
          [k2, -60],
        ] as Array<[number, number]>) {
          const arc = chain[Math.min(index, chain.length - 1)];
          const tangent = (Math.atan2(arc.end[1] - arc.start[1], arc.end[0] - arc.start[0]) * 180) / Math.PI;
          addLeaf(arc.exact!.end, tangent, offset, `study-side-${chainIndex}-${index}`);
        }
      }
    });
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const include = ([x, y]: GuidePoint): void => {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  };
  for (const path of paths) for (const point of path) include(point);
  for (const chain of chains) {
    for (const arc of chain) {
      for (const t of [0, 0.25, 0.5, 0.75, 1]) include(pointOnArc(arc, t));
    }
  }
  for (const leafDeco of leaves) {
    include([num(leafDeco.base.x), num(leafDeco.base.y)]);
    include([num(leafDeco.tip.x), num(leafDeco.tip.y)]);
  }
  const padX = (maxX - minX) * 0.08 || 1;
  const padY = (maxY - minY) * 0.08 || 1;
  minX -= padX;
  maxX += padX;
  minY -= padY;
  maxY += padY;

  const margin = { left: 26, right: 26, top: 58, bottom: 24 };
  const plotW = W - margin.left - margin.right;
  const plotH = H - margin.top - margin.bottom;
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const scale = Math.min(plotW / spanX, plotH / spanY);
  const offsetX = margin.left + (plotW - spanX * scale) / 2;
  const offsetY = margin.top + (plotH - spanY * scale) / 2;
  const px = (x: number): number => offsetX + (x - minX) * scale;
  const py = (y: number): number => offsetY + (maxY - y) * scale;
  const pt = (point: GuidePoint): string => `${fmt(px(point[0]))} ${fmt(py(point[1]))}`;

  const hiddenPathD = (points: GuidePoint[]): string => {
    const step = Math.max(1, Math.floor(points.length / 80));
    const kept: GuidePoint[] = [];
    for (let i = 0; i < points.length; i += step) kept.push(points[i]);
    const last = points[points.length - 1];
    if (kept[kept.length - 1] !== last) kept.push(last);
    return kept.map((point, index) => `${index ? "L" : "M"}${pt(point)}`).join(" ");
  };

  const arcVine: ArcVine = {
    main: chains[0],
    branches: chains.slice(1),
    leaves,
    frame: { minX, maxX, minZ: minY, maxZ: maxY },
    angles,
    minAngle: angles.length ? Math.min(...angles) : 0,
    maxAngle: angles.length ? Math.max(...angles) : 0,
    deviation: maxBow,
    deviationPercent: (maxBow / diagonal) * 100,
    arcCount: chains.reduce((sum, chain) => sum + chain.length, 0),
    branchArcCount: chains.slice(1).reduce((sum, chain) => sum + chain.length, 0),
  };
  const smooth = smoothBezierFromArcs(arcVine, diagonal);
  const smoothPath = (chain: typeof smooth.main): string => {
    if (!chain.spans.length) return "";
    let d = `M${pt(chain.spans[0].p0)}`;
    for (const span of chain.spans) {
      d += ` C${pt(span.c1)} ${pt(span.c2)} ${pt(span.p3)}`;
    }
    return d;
  };
  const smoothMain = smoothPath(smooth.main);
  const smoothBranches = smooth.branches.map(smoothPath).filter(Boolean).join(" ");
  const leafPaths = leaves
    .map((leafDeco) => {
      const base = pt([num(leafDeco.base.x), num(leafDeco.base.y)]);
      const tip = pt([num(leafDeco.tip.x), num(leafDeco.tip.y)]);
      const radius = fmt(num(leafDeco.radius) * scale);
      const sweeps = leafDeco.arcs.map((arc) => (arc.ccw === 1 ? 0 : 1));
      return (
        `M${base} A${radius} ${radius} 0 0 ${sweeps[0]} ${tip} ` +
        `M${base} A${radius} ${radius} 0 0 ${sweeps[1]} ${tip}`
      );
    })
    .join(" ");
  const guideMarkup = paths
    .map(
      (path) =>
        `<path d="${hiddenPathD(path)}" fill="none" stroke="none" data-role="guide" aria-hidden="true"/>`,
    )
    .join("\n    ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${options.title}">
  <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
  <text x="${margin.left}" y="28" font-family="Georgia, serif" font-size="15" font-weight="600" fill="${INK}">${options.title}</text>
  ${options.subtitle ? `<text x="${margin.left}" y="45" font-family="ui-monospace, Menlo, monospace" font-size="10" fill="${MUTED}">${options.subtitle}</text>` : ""}
  <g data-role="study-guide" fill="none" stroke="none" aria-hidden="true">
    ${guideMarkup}
  </g>
  <g data-role="study-vine" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="${smoothMain}" data-role="study-main"/>
    <path d="${smoothBranches || "M0 0"}" data-role="study-branches"/>
  </g>
  <g data-role="leaves" data-leaf-count="${leaves.length}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${leafPaths}"/></g>
</svg>`;
}
