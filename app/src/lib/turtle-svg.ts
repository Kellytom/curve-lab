/**
 * app/src/lib/turtle-svg.ts — SVG writer for the turtle high-level curve,
 * companion sides, x-axis datum and (only when present) problem markers.
 */

import { num, type Qa } from "./exact-rational.ts";
import { catmullRomD } from "./svg.ts";
import {
  type ArcOp,
  type Companions,
  type HighLevelCurve,
  type PathOp,
  type TurtleBuildResult,
  type TurtlePrimitive,
  pathOpPolyline,
} from "./turtle-path.ts";
import type { CurvePoint } from "./variety-outlier-svg.ts";
import { turtleEditPoints } from "./turtle-edit.ts";

const W = 900;
const H = 560;
const INK = "#111111";
const SIDE_INK = "#444444";
const AXIS = "#9b8a6b";
const FLAG = "#b3261e";

const fmt = (value: number, places = 2): string => {
  const s = value.toFixed(places);
  return s.replace(/\.?0+$/, "") || "0";
};

export interface TurtleSvgOptions {
  title?: string;
  width?: string;
  /** draw the grey fitted variety formula (default true) */
  showFit?: boolean;
  /** draw the 1 pt companion sides (default true) */
  showCompanions?: boolean;
  /** draw the main turtle curve, branches, markers and axes (default true) */
  showMain?: boolean;
}

/** two complementary pastels for a binary split, and a wider pastel palette for 3+ branches */
export const TURTLE_BRANCH_COLORS = {
  pair: ["#8ab8d9", "#e7a977"],
  palette: ["#8ab8d9", "#e7a977", "#9ccf9a", "#c9b3df", "#f0d58c"],
};

interface Mapping {
  px: (x: number) => number;
  py: (y: number) => number;
  scale: number;
}

function mapping(points: CurvePoint[]): Mapping {
  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;
  for (const [x, y] of points) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const pad = Math.max(spanX, spanY) * 0.08 + 0.5;
  const left = minX - pad;
  const right = maxX + pad;
  const bottom = minY - pad;
  const top = maxY + pad;
  const margin = { left: 64, right: 34, top: 62, bottom: 58 };
  const plotW = W - margin.left - margin.right;
  const plotH = H - margin.top - margin.bottom;
  const width = right - left || 1;
  const height = top - bottom || 1;
  const scale = Math.min(plotW / width, plotH / height);
  const offsetX = margin.left + (plotW - width * scale) / 2;
  const offsetY = margin.top + (plotH - height * scale) / 2;
  return {
    scale,
    px: (x: number) => offsetX + (x - left) * scale,
    py: (y: number) => offsetY + (top - y) * scale,
  };
}

const pt = (m: Mapping, p: { x: number; y: number }): string => `${fmt(m.px(p.x))} ${fmt(m.py(p.y))}`;

function mappedPath(ops: PathOp[], m: Mapping): string {
  if (!ops.length) return "";
  const first = ops[0].start;
  let d = `M${pt(m, { x: num(first.x), y: num(first.y) })}`;
  let cursor = { x: num(first.x), y: num(first.y) };
  for (const op of ops) {
    const start = { x: num(op.start.x), y: num(op.start.y) };
    const end = { x: num(op.end.x), y: num(op.end.y) };
    if (Math.hypot(start.x - cursor.x, start.y - cursor.y) > 1e-7) {
      d += ` L${pt(m, start)}`;
    }
    if (op.kind === "line") {
      d += ` L${pt(m, end)}`;
    } else {
      const arc = op as ArcOp;
      const r = fmt(num(arc.radius) * m.scale, 3);
      const sweep = arc.side === "left" ? 0 : 1;
      d += ` A${r} ${r} 0 ${arc.large ? 1 : 0} ${sweep} ${pt(m, end)}`;
    }
    cursor = end;
  }
  return d;
}

/** branch traces are separate subpaths: a gap between primitives starts a new M */
function mappedBranchPath(primitives: TurtlePrimitive[], m: Mapping): string {
  if (!primitives.length) return "";
  let d = "";
  let cursor: { x: number; y: number } | null = null;
  for (const primitive of primitives) {
    const op = primitive.op;
    const start = { x: num(op.start.x), y: num(op.start.y) };
    const end = { x: num(op.end.x), y: num(op.end.y) };
    if (!cursor || Math.hypot(start.x - cursor.x, start.y - cursor.y) > 1e-7) {
      d += ` M${pt(m, start)}`;
    }
    if (op.kind === "line") {
      d += ` L${pt(m, end)}`;
    } else {
      const arc = op as ArcOp;
      const r = fmt(num(arc.radius) * m.scale, 3);
      const sweep = arc.side === "left" ? 0 : 1;
      d += ` A${r} ${r} 0 ${arc.large ? 1 : 0} ${sweep} ${pt(m, end)}`;
    }
    cursor = end;
  }
  return d.trim();
}

export function turtleSvg(result: TurtleBuildResult, options: TurtleSvgOptions = {}): string {
  if (!result.ok || !result.curve || !result.companions) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Turtle script errors"><rect width="${W}" height="${H}" fill="#ffffff"/><text x="64" y="60" font-family="Georgia, serif" font-size="18" fill="${INK}">Turtle script has errors</text></svg>`;
  }
  const curve = result.curve;
  const companions: Companions = result.companions;
  const showFit = options.showFit ?? true;
  const showCompanions = options.showCompanions ?? true;
  const showMain = options.showMain ?? true;
  const points: CurvePoint[] = [
    [0, 0],
    [0, 0],
  ];
  if (showMain) {
    for (const primitive of curve.primitives) {
      for (const point of pathOpPolyline(primitive.op, 24)) points.push(point);
    }
  }
  if (showCompanions) {
    for (const op of [...companions.left, ...companions.right]) {
      for (const point of pathOpPolyline(op, 20)) points.push(point);
    }
  }
  if (showMain) {
    for (const problem of result.problems) {
      if (problem.point) points.push(problem.point);
    }
  }
  const fit = result.varietyFit;
  if (showFit && fit) for (const point of fit.greyPoints) points.push(point);
  const m = mapping(points);
  const mainPrimitives = curve.primitives.filter((primitive) => !primitive.branch);
  const branchPrimitives = curve.primitives.filter((primitive) => primitive.branch);
  const mainOps = (mainPrimitives.length ? mainPrimitives : []).map((primitive) => primitive.op);
  const mainPath = mappedPath(mainOps, m);
  const branchGroups: Array<{ id: string; primitives: TurtlePrimitive[] }> = [];
  for (const primitive of branchPrimitives) {
    const id = primitive.branch ?? "branch";
    let group = branchGroups.find((entry) => entry.id === id);
    if (!group) {
      group = { id, primitives: [] };
      branchGroups.push(group);
    }
    group.primitives.push(primitive);
  }
  const branchColors =
    branchGroups.length <= 1
      ? [TURTLE_BRANCH_COLORS.pair[0]]
      : branchGroups.length === 2
        ? TURTLE_BRANCH_COLORS.pair
        : TURTLE_BRANCH_COLORS.palette;
  const branchMarkup = branchGroups
    .map((group, index) => {
      const color = branchColors[index % branchColors.length];
      const d = mappedBranchPath(group.primitives, m);
      return `<path d="${d}" data-role="turtle-branch-path" data-branch-id="${group.id}" stroke="${color}" vector-effect="non-scaling-stroke"/>`;
    })
    .join("\n    ");
  const leftPath = mappedPath(companions.left, m);
  const rightPath = mappedPath(companions.right, m);
  const greyPath =
    showFit && fit
      ? catmullRomD(
          fit.greyPoints.map(([x, y]) => [m.px(x), m.py(y)] as CurvePoint),
          2,
        )
      : "";
  const title = options.title ?? "Turtle high-level curve · main 2 pt + companion sides 1 pt";
  const xAxisY = m.py(0);
  const xStart = m.px(
    Math.min(...points.map((p) => p[0])) -
      Math.max(1, (Math.max(...points.map((p) => p[0])) - Math.min(...points.map((p) => p[0]))) * 0.02),
  );
  const xEnd = m.px(
    Math.max(...points.map((p) => p[0])) +
      Math.max(1, (Math.max(...points.map((p) => p[0])) - Math.min(...points.map((p) => p[0]))) * 0.02),
  );
  const origin = { x: m.px(0), y: m.py(0) };
  const endPt = { x: m.px(num(curve.end.x)), y: m.py(num(curve.end.y)) };
  const cornerMarkup = curve.corners
    .map((corner) => {
      const cx = m.px(num(corner.at.x));
      const cy = m.py(num(corner.at.y));
      return `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="3.4" fill="#ffffff" stroke="${INK}" stroke-width="1.4" data-role="turtle-corner"/>`;
    })
    .join("\n    ");
  const editPointMarkup = turtleEditPoints(curve)
    .map((point) => {
      const cx = m.px(point.x);
      const cy = m.py(point.y);
      return `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="3.2" fill="#ffffff" stroke="${INK}" stroke-width="1.2" data-role="turtle-point" data-point-id="${point.id}" data-line="${point.line}" data-point-kind="${point.kind}" data-point-role="${point.role}" data-movable="${point.movable}"><title>line ${point.line} ${point.kind} ${point.role} point — click to select, arrow keys to move</title></circle>`;
    })
    .join("\n    ");
  const problemMarkup = result.problems
    .filter((problem) => problem.point)
    .map((problem) => {
      const point = problem.point!;
      return `<circle cx="${fmt(m.px(point[0]))}" cy="${fmt(m.py(point[1]))}" r="4" fill="${FLAG}" stroke="#ffffff" stroke-width="1" data-role="turtle-problem" data-problem-kind="${problem.kind}"><title>${problem.message}</title></circle>`;
    })
    .join("\n    ");
  const tierText = `${curve.tier === "integer" ? "integer lattice" : "exact rational fractions"}${
    curve.approxAngles ? " · degree labels approximate" : ""
  }`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${title}" data-role="turtle-figure">
  <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
  <text x="64" y="26" font-family="Georgia, serif" font-size="17" font-weight="600" fill="${INK}">Fig. T1 · ${title}</text>
  <text x="64" y="43" font-family="ui-monospace, Menlo, monospace" font-size="10" fill="#555555">${tierText} · degrees approximate${showFit ? ` · grey fit: ${fit ? `${fit.familyId} (residual ${fit.residual.toFixed(3)})` : "none"}` : ""}${showCompanions ? ` · sides L ${fmt(companions.leftWidth)} / R ${fmt(companions.rightWidth)} · crossings ${companions.intersections}` : ""}${result.problems.length ? ` · ${result.problems.length} problem${result.problems.length === 1 ? "" : "s"}` : ""}</text>
  ${
    showMain
      ? `<line x1="${fmt(xStart)}" y1="${fmt(xAxisY)}" x2="${fmt(xEnd)}" y2="${fmt(xAxisY)}" stroke="${AXIS}" stroke-width="1" stroke-dasharray="5 4" data-role="turtle-x-axis"/>
  <text x="${fmt(xEnd)}" y="${fmt(xAxisY - 8)}" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="${AXIS}">x-axis baseline (y = 0)</text>
  <line x1="${fmt(origin.x)}" y1="${fmt(m.py(Math.max(...points.map((p) => p[1])) + 0.5))}" x2="${fmt(origin.x)}" y2="${fmt(m.py(Math.min(...points.map((p) => p[1])) - 0.5))}" stroke="${AXIS}" stroke-width="0.7" opacity="0.5" data-role="turtle-y-axis"/>`
      : ""
  }
  ${showFit && fit ? `<g data-role="turtle-variety-fit" fill="none" stroke="#9a9a9a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>grey rough fit: ${fit.formulaWithParams}</title><path d="${greyPath}" data-role="turtle-variety-fit-path" vector-effect="non-scaling-stroke"/></g>` : ""}
  ${
    showCompanions
      ? `<g data-role="turtle-companions" fill="none" stroke="${SIDE_INK}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" data-left-width="${fmt(companions.leftWidth)}" data-right-width="${fmt(companions.rightWidth)}">
    <path d="${leftPath}" data-role="turtle-companion-left" vector-effect="non-scaling-stroke"/>
    <path d="${rightPath}" data-role="turtle-companion-right" vector-effect="non-scaling-stroke"/>
  </g>`
      : ""
  }
  ${
    showMain
      ? `<g data-role="turtle-main" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="${mainPath}" data-role="turtle-main-path" vector-effect="non-scaling-stroke"/>
    ${branchMarkup}
  </g>
  <g data-role="turtle-markers">
    <circle cx="${fmt(origin.x)}" cy="${fmt(origin.y)}" r="4.2" fill="${INK}"/>
    <text x="${fmt(origin.x - 10)}" y="${fmt(origin.y + 17)}" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="${INK}">start (0, 0) heading E 0°</text>
    <circle cx="${fmt(endPt.x)}" cy="${fmt(endPt.y)}" r="4.2" fill="#ffffff" stroke="${INK}" stroke-width="1.8"/>
    <text x="${fmt(endPt.x > W - 300 ? endPt.x - 10 : endPt.x + 10)}" y="${fmt(endPt.y + 17)}"${endPt.x > W - 300 ? ' text-anchor="end"' : ""} font-family="ui-monospace, Menlo, monospace" font-size="11" fill="${INK}">end (${num(curve.end.x).toFixed(3)}, ${num(curve.end.y).toFixed(3)}) heading E 0°</text>
    ${cornerMarkup}
  </g>
  <g data-role="turtle-edit-points">
    ${editPointMarkup}
  </g>
  <g data-role="turtle-problems" fill="${FLAG}">
    ${problemMarkup}
  </g>`
      : ""
  }
  <text x="64" y="${H - 20}" font-family="ui-monospace, Menlo, monospace" font-size="11" fill="#555555">${
    showMain
      ? "main 2 pt · formula sides 1 pt · grey = rough variety fit · crossings are readouts, not problems"
      : "grey = fitted variety formula"
  }</text>
</svg>`;
}
